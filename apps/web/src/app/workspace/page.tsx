import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import {
  resolveWorkspace,
  WORKSPACE_COOKIE,
  WORKSPACE_HOME,
} from "@/lib/workspaces";
import { api } from "../../../convex/_generated/api";

/**
 * "Take me to my workspace": sign-in, onboarding and the logo land here and
 * go on to the last workspace used, or the best one for the person's role.
 */
export default async function WorkspacePage() {
  if (!(await isAuthenticated())) {
    redirect("/login?redirect=/workspace");
  }

  const access = await fetchAuthQuery(api.platform.getWorkspaceAccess);
  if (!access) {
    redirect("/login?redirect=/workspace");
  }
  if (!access.onboardingCompleted) {
    redirect("/onboarding");
  }

  const last = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  redirect(WORKSPACE_HOME[resolveWorkspace(last, access)]);
}
