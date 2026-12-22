"use client";

import {
  EnvelopeSimpleIcon as Mail,
  TrashIcon as Trash2,
  UserPlusIcon as UserPlus,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getErrorMessage } from "@/lib/error-message";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type Role = "staff" | "super_admin";

interface PendingInvite {
  _id: Id<"role_invites">;
  createdAt: number;
  email: string;
  role: string;
}

export function InviteRoleDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("staff");
  const [isLoading, setIsLoading] = useState(false);

  const inviteToRole = useMutation(api.profiles.inviteToRole);
  const revokeInvite = useMutation(api.profiles.revokeInvite);
  const pendingInvites = useQuery(api.profiles.getPendingInvites);
  const currentRole = useQuery(api.profiles.getRole);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Add the email of the person you’re inviting.");
      return;
    }

    setIsLoading(true);
    try {
      await inviteToRole({ email: trimmedEmail, role });
      toast.success(
        `Invited ${trimmedEmail} as ${role === "super_admin" ? "super admin" : "staff"}`
      );
      setEmail("");
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "We couldn’t send the invite. Check the email and try again."
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevoke = async (inviteEmail: string) => {
    try {
      await revokeInvite({ email: inviteEmail });
      toast.success("Invite cancelled");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "We couldn’t cancel the invite. Try again.")
      );
    }
  };

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button className="min-h-11 sm:min-h-9">
          <UserPlus aria-hidden className="size-4" />
          Invite to the team
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite someone to the team</DialogTitle>
          <DialogDescription>
            They get the role the next time they sign up or log in with this
            email.
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={handleInvite}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              className="h-10"
              id="invite-email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com…"
              type="email"
              value={email}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-role">Role</Label>
            <Select
              onValueChange={(value) => setRole(value as Role)}
              value={role}
            >
              <SelectTrigger className="h-10" id="invite-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="staff">Staff</SelectItem>
                {currentRole === "super_admin" && (
                  <SelectItem value="super_admin">Super admin</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <Button className="h-11" disabled={isLoading} type="submit">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-4 animate-spin rounded-full border-2 border-current/20 border-t-current"
                />
                Sending…
              </div>
            ) : (
              <>
                <Mail aria-hidden className="size-4" />
                Send invite
              </>
            )}
          </Button>
        </form>

        {pendingInvites && pendingInvites.length > 0 && (
          <div className="border-border flex flex-col gap-3 border-t pt-4">
            <h4 className="text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase">
              Waiting to accept
            </h4>
            <div className="flex flex-col gap-2">
              {pendingInvites.map((invite: PendingInvite) => (
                <div
                  className="border-border bg-muted/30 flex items-center justify-between rounded-lg border px-3 py-2"
                  key={invite._id}
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="text-foreground text-sm font-medium">
                      {invite.email}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {invite.role === "super_admin" ? "Super admin" : "Staff"}
                    </p>
                  </div>
                  {invite.role === "super_admin" &&
                  currentRole !== "super_admin" ? null : (
                    <Button
                      aria-label={`Cancel the invite for ${invite.email}`}
                      className="size-11 sm:size-9"
                      onClick={() => handleRevoke(invite.email)}
                      size="icon"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden className="text-danger size-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
