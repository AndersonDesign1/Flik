"use client";

import {
  CaretDownIcon as CaretDown,
  SparkleIcon as Sparkle,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { InviteRoleDialog } from "@/components/admin/invite-role-dialog";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { TablePager } from "@/components/dashboard/live/table-pager";
import {
  pageOf,
  useTableUrlState,
} from "@/components/dashboard/live/table-url-state";
import { TableToolbar } from "@/components/shared/table-toolbar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Role } from "@/lib/roles";
import { getRolePresentation, roleChoices } from "@/lib/roles";
import { api } from "../../../../convex/_generated/api";

type PendingAction =
  | { type: "bootstrap" }
  | { type: "role-change"; nextRole: Role; userEmail: string; userId: string };

const KEYS = { search: "q", page: "page", open: "person" };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const count = (value: number) => value.toLocaleString("en-US");

function asRole(value: string | null): Role {
  return value === "staff" || value === "super_admin" ? value : "user";
}

function initials(name: string | undefined, email: string) {
  const letters = (name?.trim() || email)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

function joined(timestamp: number) {
  return timestamp > 0 ? dateFormat.format(timestamp) : "Not recorded";
}

function UsersSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        Loading people…
      </span>
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export default function StaffUsersPage() {
  const { search, setSearch, page, setPage } = useTableUrlState(KEYS);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const users = useQuery(api.profiles.getAllUsers);
  const myRole = useQuery(api.profiles.getRole);
  const me = useQuery(api.users.getCurrentUser);
  const updateUserRole = useMutation(api.profiles.updateUserRole);
  const promoteSelfToSuperAdmin = useMutation(
    api.profiles.promoteSelfToSuperAdmin
  );

  if (users === undefined) {
    return <UsersSkeleton />;
  }

  const viewerRole = myRole === undefined ? undefined : asRole(myRole);
  const hasSuperAdmin = users.some((user) => user.role === "super_admin");
  const tally = (role: Role) =>
    users.filter((user) => asRole(user.role) === role).length;

  const needle = search.trim().toLowerCase();
  const shown = needle
    ? users.filter(
        (user) =>
          (user.name?.toLowerCase() ?? "").includes(needle) ||
          user.email.toLowerCase().includes(needle)
      )
    : users;
  const paged = pageOf(shown, page);

  const runPending = async (action: PendingAction) => {
    try {
      if (action.type === "bootstrap") {
        await promoteSelfToSuperAdmin({});
        toast.success("You’re now a super admin");
        return;
      }
      await updateUserRole({ userId: action.userId, role: action.nextRole });
      toast.success(
        `${action.userEmail} is now ${getRolePresentation(action.nextRole).label.toLowerCase()}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn’t change this role. Try again."
      );
    }
  };

  let confirmTitle = "Change this role?";
  let confirmDescription = "";
  if (pendingAction?.type === "bootstrap") {
    confirmTitle = "Make yourself a super admin?";
    confirmDescription =
      "Flik has no super admin yet. This gives your account full access, including other people’s roles.";
  } else if (pendingAction) {
    confirmDescription = `${pendingAction.userEmail} becomes ${getRolePresentation(pendingAction.nextRole).label.toLowerCase()}. They get the new access on their next page load.`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap justify-end gap-2">
        {viewerRole && viewerRole !== "super_admin" && !hasSuperAdmin ? (
          <Button
            className="min-h-11 sm:min-h-9"
            disabled={isSubmitting}
            onClick={() => setPendingAction({ type: "bootstrap" })}
            variant="quiet"
          >
            <Sparkle aria-hidden className="size-4" />
            Become super admin
          </Button>
        ) : null}
        <InviteRoleDialog />
      </div>

      <StatStrip
        stats={[
          {
            label: "People",
            value: count(users.length),
            caption: "Every account on Flik",
          },
          {
            label: "Buyers and sellers",
            value: count(tally("user")),
            caption: "No team access",
          },
          {
            label: "Staff",
            value: count(tally("staff")),
            caption: "Can use this workspace",
          },
          {
            label: "Super admins",
            value: count(tally("super_admin")),
            caption: "Can also manage the team",
          },
        ]}
      />

      <Card padding="none">
        <TableToolbar
          onSearchChange={setSearch}
          searchPlaceholder="Search people"
          searchValue={search}
          showExport={false}
          showFilter={false}
          title="Everyone"
        />
        {shown.length === 0 ? (
          <p className="text-body-sm text-muted-foreground px-5 py-10 text-center">
            {users.length === 0
              ? "No accounts yet."
              : "No one matches that search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Person</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-0">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((user) => {
                  const role = asRole(user.role);
                  const presentation = getRolePresentation(role);
                  const choices = roleChoices({
                    targetId: user._id,
                    targetRole: role,
                    viewerId: me?._id,
                    viewerRole,
                  });
                  return (
                    <TableRow key={user._id}>
                      <TableCell>
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="size-8">
                            <AvatarFallback>
                              {initials(user.name, user.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">
                              {user.name ?? "No name"}
                            </span>
                            <span className="text-caption text-muted-foreground truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={presentation.badgeVariant}>
                          {presentation.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {joined(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-end">
                        {choices.length > 0 ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                aria-label={`Change role for ${user.email}`}
                                className="min-h-11 sm:min-h-8"
                                size="sm"
                                variant="quiet"
                              >
                                Change role
                                <CaretDown aria-hidden className="size-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {choices.map((next) => (
                                <DropdownMenuItem
                                  key={next}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "role-change",
                                      nextRole: next,
                                      userEmail: user.email,
                                      userId: user._id,
                                    })
                                  }
                                >
                                  Make{" "}
                                  {getRolePresentation(
                                    next
                                  ).label.toLowerCase()}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        <TablePager
          label="People"
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={shown.length}
        />
      </Card>

      <AlertDialog
        onOpenChange={(open) => {
          if (!(open || isSubmitting)) {
            setPendingAction(null);
          }
        }}
        open={pendingAction !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmitting}
              onClick={async (event) => {
                event.preventDefault();
                if (!pendingAction || isSubmitting) {
                  return;
                }
                setIsSubmitting(true);
                try {
                  await runPending(pendingAction);
                } finally {
                  setIsSubmitting(false);
                  setPendingAction(null);
                }
              }}
            >
              {isSubmitting ? (
                <span
                  aria-hidden
                  className="size-3 animate-spin rounded-full border border-current border-t-transparent"
                />
              ) : null}
              {pendingAction?.type === "bootstrap"
                ? "Make me super admin"
                : "Change role"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
