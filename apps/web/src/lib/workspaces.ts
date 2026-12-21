export type UserType = "buyer" | "seller" | "both";

export function canAccessSellerWorkspace(userType?: string | null): boolean {
  return userType === "seller" || userType === "both";
}

export function getNextUserTypeForStore(userType?: string | null): UserType {
  if (userType === "both" || userType === "seller") {
    return userType;
  }

  if (userType === "buyer") {
    return "both";
  }

  return "seller";
}

/** The places a signed-in person works in. Admin lives inside staff. */
export type WorkspaceId = "buy" | "sell" | "staff";

export const WORKSPACE_COOKIE = "flik_workspace";

export const WORKSPACE_HOME: Record<WorkspaceId, string> = {
  buy: "/buy",
  sell: "/sell",
  staff: "/staff",
};

export interface WorkspaceAccess {
  canAccessSeller: boolean;
  canAccessStaff: boolean;
  hasStore: boolean;
}

/** Workspaces this person can open, in switcher order. */
export function availableWorkspaces(access: WorkspaceAccess): WorkspaceId[] {
  const ids: WorkspaceId[] = ["buy"];
  if (access.canAccessSeller && access.hasStore) {
    ids.push("sell");
  }
  if (access.canAccessStaff) {
    ids.push("staff");
  }
  return ids;
}

export function isWorkspaceId(value: unknown): value is WorkspaceId {
  return value === "buy" || value === "sell" || value === "staff";
}

/**
 * Where "go to my workspace" lands: the last one they used if they can
 * still open it, otherwise staff, then selling, then buying.
 */
export function resolveWorkspace(
  last: string | undefined,
  access: WorkspaceAccess
): WorkspaceId {
  const open = availableWorkspaces(access);
  if (isWorkspaceId(last) && open.includes(last)) {
    return last;
  }
  if (open.includes("staff")) {
    return "staff";
  }
  return open.includes("sell") ? "sell" : "buy";
}

/** The workspace a path belongs to, or null outside them (like /settings). */
export function workspaceForPath(pathname: string): WorkspaceId | null {
  const [, first] = pathname.split("/");
  return isWorkspaceId(first) ? first : null;
}

/** A stand-in origin: only used to check that a path stays on this site. */
const SITE_ORIGIN = "https://flik.invalid";

/**
 * The page to open after sign-in: the `redirect` the login link carried when
 * it resolves to a page on this site, otherwise the workspace picker. It
 * resolves the path the way the browser will, since URL parsing drops tabs
 * and newlines that could turn "/\t/evil.test" into "//evil.test".
 */
export function afterSignInPath(redirectParam: string | null | undefined) {
  if (!redirectParam?.startsWith("/")) {
    return "/workspace";
  }
  try {
    const url = new URL(redirectParam, SITE_ORIGIN);
    if (url.origin !== SITE_ORIGIN) {
      return "/workspace";
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/workspace";
  }
}
