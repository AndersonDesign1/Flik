"use node";

import type { GenericCtx } from "@convex-dev/better-auth";
import { createClient } from "@convex-dev/better-auth";
import { betterAuth } from "better-auth";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { createAuthOptions } from "./authOptions";
import authSchema from "./betterAuth/schema";
import { demoDatabaseHooks, demoGuard, demoSignIn } from "./lib/demo/auth";
import { superAdminGuard } from "./lib/guard";
import type { PlatformRole } from "./lib/roles";

export const authComponent = createClient<DataModel, typeof authSchema>(
  components.betterAuth,
  {
    local: {
      schema: authSchema,
    },
  }
);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  const options = createAuthOptions(ctx, authComponent.adapter(ctx));
  // The demo's fence on the auth side. See lib/demo/auth.ts.
  return betterAuth({
    ...options,
    databaseHooks: {
      user: {
        ...demoDatabaseHooks.user,
        delete: {
          after: async (user: { email: string; id: string }) => {
            if ("runMutation" in ctx) {
              await ctx.runMutation(internal.profiles.closeDeletedAccount, {
                email: user.email,
                userId: user.id,
              });
            }
          },
        },
      },
    },
    hooks: { before: demoGuard },
    plugins: [
      ...(options.plugins ?? []),
      demoSignIn(),
      superAdminGuard({
        getRole: async (userId): Promise<PlatformRole> =>
          await ctx.runQuery(internal.profiles.getRoleForAuth, { userId }),
      }),
    ],
  });
};
