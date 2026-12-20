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
      toast.error("Please enter an email address");
      return;
    }

    setIsLoading(true);
    try {
      await inviteToRole({ email: trimmedEmail, role });
      toast.success(`Invited ${trimmedEmail} as ${role}`);
      setEmail("");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "We couldn't send the invite. Check the email and try again.";
      toast.error(errorMessage);
    }
    setIsLoading(false);
  };

  const handleRevoke = async (inviteEmail: string) => {
    try {
      await revokeInvite({ email: inviteEmail });
      toast.success("Invite revoked");
    } catch {
      toast.error("We couldn't cancel the invite. Try again.");
    }
  };

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="size-4" />
          Invite User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite User to Role</DialogTitle>
          <DialogDescription>
            Invite a user to a privileged role. They will receive the role when
            they next sign up or log in.
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={handleInvite}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-email">Email Address</Label>
            <Input
              className="h-10"
              id="invite-email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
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
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <Button
            className="bg-primary hover:bg-primary-hover text-primary-foreground h-10"
            disabled={isLoading}
            type="submit"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <span className="size-4 animate-spin rounded-full border-2 border-current/20 border-t-current" />
                Sending…
              </div>
            ) : (
              <>
                <Mail className="size-4" />
                Send Invite
              </>
            )}
          </Button>
        </form>

        {pendingInvites && pendingInvites.length > 0 && (
          <div className="border-border flex flex-col gap-3 border-t pt-4">
            <h4 className="text-foreground text-sm font-medium">
              Pending Invites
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
                    <p className="text-muted-foreground text-xs capitalize">
                      {invite.role}
                    </p>
                  </div>
                  <Button
                    onClick={() => handleRevoke(invite.email)}
                    size="icon"
                    variant="ghost"
                  >
                    <Trash2 className="text-error-red size-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
