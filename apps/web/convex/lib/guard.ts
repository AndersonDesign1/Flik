/**
 * Better Auth's admin endpoints check what the caller may do, never who they
 * do it to, so staff could ban a super admin. This plugin adds that check:
 * only a super admin can act on a super admin's account or sessions.
 */
import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import type { PlatformRole } from "./roles";
import { normalizeRole } from "./roles";

function field(source: unknown, key: string): string | undefined {
  if (typeof source !== "object" || source === null) {
    return undefined;
  }
  const value = (source as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

export function superAdminGuard(options: {
  /** The role on someone's Flik profile, which is the one that counts. */
  getRole: (userId: string) => Promise<PlatformRole>;
}) {
  return {
    id: "flik-super-admin-guard",
    hooks: {
      before: [
        {
          matcher: (context) => context.path?.startsWith("/admin/") ?? false,
          handler: createAuthMiddleware(async (ctx) => {
            const actor = await getSessionFromCtx(ctx);
            if (!actor) {
              return;
            }
            const token = field(ctx.body, "sessionToken");
            const targetId =
              field(ctx.body, "userId") ??
              field(ctx.query, "userId") ??
              (token
                ? (await ctx.context.internalAdapter.findSession(token))?.user
                    .id
                : undefined);
            if (!targetId || targetId === actor.user.id) {
              return;
            }
            const target =
              await ctx.context.internalAdapter.findUserById(targetId);
            const isSuperAdmin =
              normalizeRole(field(target, "role")) === "super_admin" ||
              (await options.getRole(targetId)) === "super_admin";
            if (
              isSuperAdmin &&
              (await options.getRole(actor.user.id)) !== "super_admin"
            ) {
              throw new APIError("FORBIDDEN", {
                message: "Only a super admin can do this to a super admin.",
              });
            }
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
