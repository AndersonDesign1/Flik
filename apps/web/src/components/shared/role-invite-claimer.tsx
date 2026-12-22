"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";

/** Gives someone the role they were invited to, wherever they log in. */
export function RoleInviteClaimer() {
  const hasInvite = useQuery(api.profiles.hasRoleInvite);
  const claimRoleInvite = useMutation(api.profiles.claimRoleInvite);

  useEffect(() => {
    if (hasInvite) {
      claimRoleInvite().catch(() => {
        // The invite stays, so the next page tries again.
      });
    }
  }, [claimRoleInvite, hasInvite]);

  return null;
}
