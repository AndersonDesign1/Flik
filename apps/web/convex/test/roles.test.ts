import { beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  getBetterAuthRole,
  getProfile,
  openStore,
  productArgs,
  signInAs,
} from "./harness.utils";

let t: TestBackend;

beforeEach(() => {
  t = createTestBackend();
});

describe("updateUserRole", () => {
  test("a regular user cannot change anyone's role", async () => {
    const user = await createUser(t);
    const target = await createUser(t);

    signInAs(user);
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        userId: target._id,
        role: "staff",
      })
    ).rejects.toThrow("Only staff or super admins");
  });

  test("staff can promote a user to staff, and the role reaches Better Auth", async () => {
    const staff = await createUser(t, { role: "staff" });
    const target = await createUser(t);

    signInAs(staff);
    await t.mutation(api.profiles.updateUserRole, {
      userId: target._id,
      role: "staff",
    });

    expect((await getProfile(t, target._id))?.role).toBe("staff");
    expect(await getBetterAuthRole(t, target._id)).toBe("staff");
  });

  test("staff can't give a role to someone with an unconfirmed email", async () => {
    const target = await createUser(t, { emailVerified: false });

    signInAs(await createUser(t, { role: "staff" }));
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        userId: target._id,
        role: "staff",
      })
    ).rejects.toThrow("confirm their email");
    expect((await getProfile(t, target._id))?.role).toBe("user");
    expect(await getBetterAuthRole(t, target._id)).not.toBe("staff");

    signInAs(await createUser(t, { role: "super_admin" }));
    await t.mutation(api.profiles.updateUserRole, {
      userId: target._id,
      role: "staff",
    });
    expect((await getProfile(t, target._id))?.role).toBe("staff");
  });

  test("staff can still take a role from someone with an unconfirmed email", async () => {
    const target = await createUser(t, { emailVerified: false, role: "staff" });
    signInAs(await createUser(t, { role: "staff" }));
    await t.mutation(api.profiles.updateUserRole, {
      userId: target._id,
      role: "user",
    });
    expect((await getProfile(t, target._id))?.role).toBe("user");
  });

  test("staff cannot make anyone a super admin", async () => {
    const staff = await createUser(t, { role: "staff" });
    const target = await createUser(t);

    signInAs(staff);
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        userId: target._id,
        role: "super_admin",
      })
    ).rejects.toThrow("Only super admins can assign super admin role");
  });

  test("staff cannot demote a super admin", async () => {
    const staff = await createUser(t, { role: "staff" });
    const superAdmin = await createUser(t, { role: "super_admin" });

    signInAs(staff);
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        userId: superAdmin._id,
        role: "user",
      })
    ).rejects.toThrow("Only super admins can modify super admin accounts");
    expect((await getProfile(t, superAdmin._id))?.role).toBe("super_admin");
  });

  test("nobody can change their own role", async () => {
    const superAdmin = await createUser(t, { role: "super_admin" });

    signInAs(superAdmin);
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        userId: superAdmin._id,
        role: "user",
      })
    ).rejects.toThrow("You can't change your own role");
  });

  test("a super admin can demote another super admin", async () => {
    const superAdmin = await createUser(t, { role: "super_admin" });
    const other = await createUser(t, { role: "super_admin" });

    signInAs(superAdmin);
    await t.mutation(api.profiles.updateUserRole, {
      userId: other._id,
      role: "user",
    });

    expect((await getProfile(t, other._id))?.role).toBe("user");
    expect(await getBetterAuthRole(t, other._id)).toBe("user");
  });
});

describe("role invites", () => {
  test("only staff and super admins can invite", async () => {
    const user = await createUser(t);

    signInAs(user);
    await expect(
      t.mutation(api.profiles.inviteToRole, {
        email: "new@flik.test",
        role: "staff",
      })
    ).rejects.toThrow("Only staff or super admins");
  });

  test("staff cannot invite a super admin", async () => {
    const staff = await createUser(t, { role: "staff" });

    signInAs(staff);
    await expect(
      t.mutation(api.profiles.inviteToRole, {
        email: "new@flik.test",
        role: "super_admin",
      })
    ).rejects.toThrow("Only super admins can invite another super admin");
  });

  test("inviting the same email twice updates the one invite", async () => {
    const superAdmin = await createUser(t, { role: "super_admin" });

    signInAs(superAdmin);
    const first = await t.mutation(api.profiles.inviteToRole, {
      email: "New@Flik.test",
      role: "staff",
    });
    const second = await t.mutation(api.profiles.inviteToRole, {
      email: "new@flik.test",
      role: "super_admin",
    });

    expect(second).toBe(first);
    const invites = await t.query(api.profiles.getPendingInvites, {});
    expect(invites).toHaveLength(1);
    expect(invites[0]).toMatchObject({
      email: "new@flik.test",
      role: "super_admin",
    });
  });

  test("pending invites are hidden from regular users", async () => {
    const superAdmin = await createUser(t, { role: "super_admin" });
    signInAs(superAdmin);
    await t.mutation(api.profiles.inviteToRole, {
      email: "new@flik.test",
      role: "staff",
    });

    signInAs(await createUser(t));
    expect(await t.query(api.profiles.getPendingInvites, {})).toEqual([]);
  });

  test("an invited person gets the role when they finish onboarding", async () => {
    const staff = await createUser(t, { role: "staff" });
    signInAs(staff);
    await t.mutation(api.profiles.inviteToRole, {
      email: "invited@flik.test",
      role: "staff",
    });

    const invited = await createUser(t, {
      email: "invited@flik.test",
      profile: false,
    });
    signInAs(invited);
    await t.mutation(api.profiles.updateProfile, { userType: "buyer" });

    expect((await getProfile(t, invited._id))?.role).toBe("staff");
    signInAs(staff);
    expect(await t.query(api.profiles.getPendingInvites, {})).toEqual([]);
  });

  test("claiming an invite never lowers an existing role", async () => {
    const superAdmin = await createUser(t, {
      role: "super_admin",
      email: "boss@flik.test",
    });
    const otherSuperAdmin = await createUser(t, { role: "super_admin" });
    signInAs(otherSuperAdmin);
    await t.mutation(api.profiles.inviteToRole, {
      email: "boss@flik.test",
      role: "staff",
    });

    signInAs(superAdmin);
    expect(await t.mutation(api.profiles.claimRoleInvite, {})).toBe("staff");
    expect((await getProfile(t, superAdmin._id))?.role).toBe("super_admin");
  });

  test("an unverified email cannot claim an invite", async () => {
    const staff = await createUser(t, { role: "staff" });
    signInAs(staff);
    await t.mutation(api.profiles.inviteToRole, {
      email: "unverified@flik.test",
      role: "staff",
    });

    signInAs(
      await createUser(t, {
        email: "unverified@flik.test",
        emailVerified: false,
      })
    );
    await expect(t.mutation(api.profiles.claimRoleInvite, {})).rejects.toThrow(
      "Email must be verified"
    );
  });

  test("an invite can be revoked with the email as it was typed", async () => {
    const staff = await createUser(t, { role: "staff" });
    signInAs(staff);
    await t.mutation(api.profiles.inviteToRole, {
      email: "Mixed.Case@Flik.test",
      role: "staff",
    });

    expect(
      await t.mutation(api.profiles.revokeInvite, {
        email: "Mixed.Case@Flik.test",
      })
    ).toBe(true);
    expect(await t.query(api.profiles.getPendingInvites, {})).toEqual([]);
  });
});

describe("promoteSelfToSuperAdmin", () => {
  test("the first user on an empty platform can bootstrap super admin", async () => {
    const first = await createUser(t);

    signInAs(first);
    await t.mutation(api.profiles.promoteSelfToSuperAdmin, {});

    expect((await getProfile(t, first._id))?.role).toBe("super_admin");
    expect(await getBetterAuthRole(t, first._id)).toBe("super_admin");
  });

  test("nobody can self-promote once a super admin exists", async () => {
    await createUser(t, { role: "super_admin" });
    const staff = await createUser(t, { role: "staff" });

    signInAs(staff);
    await expect(
      t.mutation(api.profiles.promoteSelfToSuperAdmin, {})
    ).rejects.toThrow("A super admin already exists");
  });

  test("a regular user cannot self-promote once staff exist", async () => {
    await createUser(t, { role: "staff" });
    const user = await createUser(t);

    signInAs(user);
    await expect(
      t.mutation(api.profiles.promoteSelfToSuperAdmin, {})
    ).rejects.toThrow("Only staff users can bootstrap");
    expect((await getProfile(t, user._id))?.role).toBe("user");
  });

  test("an unverified email cannot self-promote", async () => {
    signInAs(await createUser(t, { emailVerified: false }));
    await expect(
      t.mutation(api.profiles.promoteSelfToSuperAdmin, {})
    ).rejects.toThrow("Email must be verified");
  });
});

describe("invites and unconfirmed emails", () => {
  async function invite(email: string, role: "staff" | "super_admin") {
    signInAs(await createUser(t, { role: "super_admin" }));
    await t.mutation(api.profiles.inviteToRole, { email, role });
  }
  const pendingInvites = () =>
    t.run(async (ctx) => ctx.db.query("role_invites").collect());

  test("a photo or a profile save doesn't claim one", async () => {
    await invite("boss@flik.test", "super_admin");
    const stranger = await createUser(t, {
      email: "boss@flik.test",
      emailVerified: false,
      profile: false,
    });
    signInAs(stranger);
    const storageId = await t.run(async (ctx) =>
      ctx.storage.store(new Blob(["photo"]))
    );
    await t.mutation(api.profiles.setAvatar, { storageId });
    expect((await getProfile(t, stranger._id))?.role).toBe("user");
    expect(await t.query(api.profiles.hasRoleInvite, {})).toBe(false);
    expect(await pendingInvites()).toHaveLength(1);
  });

  test("a confirmed email claims it, and both records agree", async () => {
    await invite("new@flik.test", "staff");
    const person = await createUser(t, {
      email: "new@flik.test",
      profile: false,
    });
    signInAs(person);
    const storageId = await t.run(async (ctx) =>
      ctx.storage.store(new Blob(["photo"]))
    );
    await t.mutation(api.profiles.setAvatar, { storageId });
    expect((await getProfile(t, person._id))?.role).toBe("staff");
    expect(await getBetterAuthRole(t, person._id)).toBe("staff");
  });

  test("someone invited after they joined can claim it", async () => {
    const person = await createUser(t, { email: "old@flik.test" });
    await invite("old@flik.test", "staff");
    signInAs(person);
    expect(await t.query(api.profiles.hasRoleInvite, {})).toBe(true);
    await t.mutation(api.profiles.claimRoleInvite, {});
    expect((await getProfile(t, person._id))?.role).toBe("staff");
    expect(await getBetterAuthRole(t, person._id)).toBe("staff");
    expect(await t.query(api.profiles.hasRoleInvite, {})).toBe(false);
  });

  test("a new role replaces a waiting invite", async () => {
    const person = await createUser(t, {
      email: "ex@flik.test",
      role: "staff",
    });
    await invite("ex@flik.test", "staff");
    await t.mutation(api.profiles.updateUserRole, {
      role: "user",
      userId: person._id,
    });
    expect(await pendingInvites()).toHaveLength(0);
  });

  test("staff can't change or cancel a super admin invite", async () => {
    await invite("boss@flik.test", "super_admin");
    signInAs(await createUser(t, { role: "staff" }));
    await expect(
      t.mutation(api.profiles.inviteToRole, {
        email: "boss@flik.test",
        role: "staff",
      })
    ).rejects.toThrow("Only a super admin");
    await expect(
      t.mutation(api.profiles.revokeInvite, { email: "boss@flik.test" })
    ).rejects.toThrow("Only a super admin");
    expect((await pendingInvites())[0].role).toBe("super_admin");
  });
});

describe("store owners", () => {
  test("a late onboarding answer doesn't lock them out of selling", async () => {
    const owner = await createUser(t, { userType: "seller" });
    await openStore(t, owner);
    signInAs(owner);
    await t.mutation(api.profiles.updateProfile, { userType: "buyer" });
    expect((await getProfile(t, owner._id))?.userType).toBe("both");
  });

  test("one who is already locked out can sell again", async () => {
    const owner = await createUser(t, { userType: "buyer" });
    await openStore(t, owner);
    signInAs(owner);
    const access = await t.query(api.platform.getWorkspaceAccess, {});
    expect(access?.canAccessSeller).toBe(true);
    await expect(
      t.mutation(api.products.createProduct, productArgs())
    ).resolves.toBeDefined();
  });
});
