import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";

export type Role = "user" | "staff" | "super_admin";

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

interface RolePresentation {
  badgeVariant: BadgeVariant;
  label: string;
  shortLabel: string;
}

const ROLE_PRESENTATION: Record<Role, RolePresentation> = {
  user: {
    label: "User",
    badgeVariant: "secondary",
    shortLabel: "User",
  },
  staff: {
    label: "Staff",
    badgeVariant: "info",
    shortLabel: "Staff",
  },
  super_admin: {
    label: "Super admin",
    badgeVariant: "default",
    shortLabel: "Super",
  },
};

export function getRolePresentation(role: Role): RolePresentation {
  return ROLE_PRESENTATION[role];
}

const ROLES: Role[] = ["user", "staff", "super_admin"];

/**
 * The roles someone may move another account to, matching what the server
 * allows: nobody changes their own role, only super admins touch super
 * admins, and only super admins hand out super admin.
 */
export function roleChoices({
  targetId,
  targetRole,
  viewerId,
  viewerRole,
}: {
  targetId: string;
  targetRole: Role;
  viewerId?: string;
  viewerRole?: Role;
}): Role[] {
  const canManage = viewerRole === "staff" || viewerRole === "super_admin";
  if (!canManage || targetId === viewerId) {
    return [];
  }
  if (targetRole === "super_admin" && viewerRole !== "super_admin") {
    return [];
  }
  return ROLES.filter(
    (role) =>
      role !== targetRole &&
      (role !== "super_admin" || viewerRole === "super_admin")
  );
}
