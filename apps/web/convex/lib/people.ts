/**
 * Looking people up, by realm. Live people are Better Auth accounts; demo
 * people are rows in `demo_people`. Modules use these helpers instead of the
 * Better Auth component, so a demo caller can never read a real account and a
 * live caller never sees a made-up one.
 */
import { components } from "../_generated/api";
import { authComponent } from "../auth";
import type { DirectoryUser } from "./directory";
import { collectAllAuthUsers } from "./directory";
import type { MutationCtx, QueryCtx } from "./functions";
import { isDemoEmail } from "./realm";
import type { PlatformRole } from "./roles";

export interface Person {
  _id: string;
  createdAt?: number;
  email: string;
  emailVerified: boolean;
  image?: string;
  name?: string;
}

export async function getPerson(
  ctx: QueryCtx,
  id: string
): Promise<Person | null> {
  if (ctx.realm === "demo") {
    const row = await ctx.db
      .query("demo_people")
      .withIndex("by_person_id", (q) => q.eq("personId", id))
      .first();
    return row
      ? {
          _id: row.personId,
          createdAt: row.createdAt,
          email: row.email,
          // Made-up people have no inbox to confirm.
          emailVerified: true,
          name: row.name,
        }
      : null;
  }
  const user = await authComponent.getAnyUserById(ctx, id);
  if (!user || isDemoEmail(user.email)) {
    return null;
  }
  return {
    _id: user._id,
    createdAt: user.createdAt,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? undefined,
    name: user.name ?? undefined,
  };
}

/** Everyone in the caller's realm, newest first. */
export async function listPeople(
  ctx: QueryCtx,
  makeError: (message: string) => Error
): Promise<DirectoryUser[]> {
  if (ctx.realm === "demo") {
    const rows = await ctx.db.query("demo_people").collect();
    return rows
      .map((row) => ({
        _id: row.personId,
        createdAt: row.createdAt,
        email: row.email,
        name: row.name,
      }))
      .sort((left, right) => right.createdAt - left.createdAt);
  }
  const users = await collectAllAuthUsers(ctx, makeError);
  return users.filter((user) => !isDemoEmail(user.email));
}

/**
 * Keeps the Better Auth role in step with a live profile's role. In the demo,
 * roles only exist on demo profiles, so this never touches an account there,
 * and a demo admin can't gain Better Auth admin tools over real accounts.
 */
export async function mirrorAuthRole(
  ctx: MutationCtx,
  userId: string,
  role: PlatformRole
): Promise<void> {
  if (ctx.realm === "demo") {
    return;
  }
  // updateOne, not updateMany: updateMany is paginated and requires
  // paginationOpts, so calling it without them failed validation and rolled
  // back every role change.
  await ctx.runMutation(components.betterAuth.adapter.updateOne, {
    input: {
      model: "user",
      update: {
        role,
        updatedAt: Date.now(),
      },
      where: [{ field: "_id", operator: "eq", value: userId }],
    },
  });
}
