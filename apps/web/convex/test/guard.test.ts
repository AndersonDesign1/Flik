import { beforeEach, describe, expect, test } from "bun:test";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin } from "better-auth/plugins";
import {
  FLIK_AUTH_ADMIN_ROLES,
  flikAuthAccessControl,
  flikAuthRoles,
} from "../../src/lib/auth-permissions";
import { superAdminGuard } from "../lib/guard";
import type { PlatformRole } from "../lib/roles";

const PASSWORD = "password-123";

let roles: Map<string, PlatformRole>;
let db: Record<string, Record<string, unknown>[]>;

function createTestAuth() {
  return betterAuth({
    baseURL: "http://localhost:3000",
    database: memoryAdapter(db),
    emailAndPassword: { enabled: true },
    plugins: [
      admin({
        ac: flikAuthAccessControl,
        adminRoles: FLIK_AUTH_ADMIN_ROLES,
        defaultRole: "user",
        roles: flikAuthRoles,
      }),
      superAdminGuard({
        getRole: (userId) => Promise.resolve(roles.get(userId) ?? "user"),
      }),
    ],
    secret: "x".repeat(40),
  });
}

let auth: ReturnType<typeof createTestAuth>;

/** Signs someone up; the sign-in record can lag behind their Flik role. */
async function join(email: string, role: PlatformRole, authRole = role) {
  const { user } = await auth.api.signUpEmail({
    body: { email, name: email, password: PASSWORD },
  });
  const row = db.user.find((entry) => entry.id === user.id);
  if (row) {
    row.role = authRole;
  }
  roles.set(user.id, role);
  return user.id;
}

async function headersFor(email: string) {
  const response = await auth.api.signInEmail({
    asResponse: true,
    body: { email, password: PASSWORD },
  });
  const cookie = response.headers.get("set-cookie")?.split(";")[0] ?? "";
  return new Headers({ cookie });
}

beforeEach(() => {
  roles = new Map();
  db = { account: [], session: [], user: [], verification: [] };
  auth = createTestAuth();
});

describe("superAdminGuard", () => {
  test("staff can't ban, edit or log out a super admin", async () => {
    const boss = await join("boss@flik.test", "super_admin");
    await join("staff@flik.test", "staff");
    await headersFor("boss@flik.test");
    const headers = await headersFor("staff@flik.test");
    const token = String(
      db.session.find((session) => session.userId === boss)?.token
    );

    const attempts = [
      auth.api.banUser({ body: { userId: boss }, headers }),
      auth.api.adminUpdateUser({
        body: { data: { email: "evil@flik.test" }, userId: boss },
        headers,
      }),
      auth.api.listUserSessions({ body: { userId: boss }, headers }),
      auth.api.revokeUserSessions({ body: { userId: boss }, headers }),
      auth.api.revokeUserSession({ body: { sessionToken: token }, headers }),
    ];
    const results = await Promise.allSettled(attempts);
    expect(results.map((result) => result.status)).toEqual(
      attempts.map(() => "rejected")
    );
    expect(String((results[0] as PromiseRejectedResult).reason)).toContain(
      "Only a super admin"
    );
    expect(String((results[4] as PromiseRejectedResult).reason)).toContain(
      "Only a super admin"
    );
  });

  test("the Flik role counts when the sign-in record is behind", async () => {
    const boss = await join("boss@flik.test", "super_admin", "user");
    await join("staff@flik.test", "staff");
    const headers = await headersFor("staff@flik.test");
    await expect(
      auth.api.banUser({ body: { userId: boss }, headers })
    ).rejects.toThrow("Only a super admin");
  });

  test("staff still manage ordinary accounts, and super admins each other", async () => {
    const user = await join("user@flik.test", "user");
    const boss = await join("boss@flik.test", "super_admin");
    await join("staff@flik.test", "staff");
    await join("chief@flik.test", "super_admin");
    await auth.api.banUser({
      body: { userId: user },
      headers: await headersFor("staff@flik.test"),
    });
    await auth.api.banUser({
      body: { userId: boss },
      headers: await headersFor("chief@flik.test"),
    });
    expect(
      db.user.filter((entry) => entry.banned).map((entry) => entry.id)
    ).toEqual([user, boss]);
  });
});
