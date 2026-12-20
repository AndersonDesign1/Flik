"use client";

import {
  DotsThreeIcon as MoreHorizontal,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  SparkleIcon as Sparkles,
  UserGearIcon as UserCog,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { InviteRoleDialog } from "@/components/admin/invite-role-dialog";
import { StatsGrid } from "@/components/shared/stats-grid";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Role } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { api } from "../../../../convex/_generated/api";

const roleConfig = {
  user: {
    bg: "bg-gray-50 dark:bg-gray-500/10",
    text: "text-gray-600 dark:text-gray-400",
    border: "border-gray-200 dark:border-gray-500/20",
  },
  super_admin: {
    bg: "bg-amber-50 dark:bg-amber-500/10",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-500/20",
  },
  staff: {
    bg: "bg-accent-teal-50 dark:bg-accent-teal/10",
    text: "text-accent-teal-700 dark:text-accent-teal",
    border: "border-accent-teal-200 dark:border-accent-teal/20",
  },
} as const;

type PendingAction =
  | {
      type: "bootstrap";
    }
  | {
      type: "role-change";
      nextRole: Role;
      userEmail: string;
      userId: string;
    };

function formatDate(timestamp: number): string {
  if (timestamp <= 0) {
    return "Unknown";
  }

  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function StaffUsersPage() {
  const [searchValue, setSearchValue] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const users = useQuery(api.profiles.getAllUsers) ?? [];
  const myRole = useQuery(api.profiles.getRole);
  const isRoleLoading = myRole === undefined;
  const updateUserRole = useMutation(api.profiles.updateUserRole);
  const promoteSelfToSuperAdmin = useMutation(
    api.profiles.promoteSelfToSuperAdmin
  );
  const hasSuperAdmin = users.some((user) => user.role === "super_admin");

  const filteredUsers = users.filter(
    (user) =>
      (user.name?.toLowerCase() ?? "").includes(searchValue.toLowerCase()) ||
      user.email.toLowerCase().includes(searchValue.toLowerCase())
  );

  const handleRoleChange = async (userId: string, role: Role) => {
    try {
      await updateUserRole({ userId, role });
      toast.success(`Role updated to ${role.replace("_", " ")}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't change this role. Try again."
      );
    }
  };

  const handleBootstrapSuperAdmin = async () => {
    try {
      await promoteSelfToSuperAdmin({});
      toast.success("You are now a super admin");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't change this role. Try again."
      );
    }
  };

  const userMetrics = [
    {
      title: "Total People",
      value: users.length.toString(),
      change: "Registered accounts",
      changeType: "neutral" as const,
      icon: Users,
    },
    {
      title: "Customers",
      value: users.filter((user) => user.role === "user").length.toString(),
      change: "Marketplace users",
      changeType: "positive" as const,
      icon: ShoppingBag,
    },
    {
      title: "Staff",
      value: users.filter((user) => user.role === "staff").length.toString(),
      change: "Operator access",
      changeType: "neutral" as const,
      icon: UserCog,
    },
    {
      title: "Super Admins",
      value: users
        .filter((user) => user.role === "super_admin")
        .length.toString(),
      change: "Owner-level access",
      changeType: "neutral" as const,
      icon: ShieldCheck,
    },
  ];

  let confirmationTitle = "Change user role?";
  let confirmationDescription = "";

  if (pendingAction?.type === "bootstrap") {
    confirmationTitle = "Become super admin?";
    confirmationDescription =
      "This will promote your current account to super admin and unlock full role management.";
  } else if (pendingAction) {
    confirmationDescription = `This will change ${pendingAction.userEmail} to ${pendingAction.nextRole.replace("_", " ")}.`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-foreground text-2xl font-semibold">Users</h2>
          <p className="text-muted-foreground text-sm">
            Manage platform people and internal access from the staff workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isRoleLoading && myRole !== "super_admin" && !hasSuperAdmin && (
            <Button
              disabled={isSubmitting}
              onClick={() => setPendingAction({ type: "bootstrap" })}
              variant="outline"
            >
              <Sparkles className="size-4" />
              Become Super Admin
            </Button>
          )}
          <InviteRoleDialog />
        </div>
      </div>

      <StatsGrid metrics={userMetrics} />

      <Card className="overflow-hidden p-0">
        <TableToolbar
          onSearchChange={setSearchValue}
          searchPlaceholder="Search people..."
          searchValue={searchValue}
          title="All People"
        />

        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="h-11 text-xs font-medium">User</TableHead>
              <TableHead className="h-11 text-xs font-medium">Role</TableHead>
              <TableHead className="h-11 text-xs font-medium">Joined</TableHead>
              <TableHead className="h-11 w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell
                  className="text-muted-foreground py-8 text-center"
                  colSpan={4}
                >
                  {users.length === 0 ? "No users found" : "No matching users"}
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => {
                const role =
                  roleConfig[user.role as keyof typeof roleConfig] ??
                  roleConfig.user;

                return (
                  <TableRow
                    className="border-border/20 hover:bg-muted/50 transition-colors"
                    key={user._id}
                  >
                    <TableCell className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-brand flex size-9 items-center justify-center rounded-full text-sm font-medium text-brand-foreground">
                          {(user.name ?? user.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <p className="text-foreground text-sm font-medium">
                            {user.name ?? "Unnamed User"}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium capitalize",
                          role.bg,
                          role.text,
                          role.border
                        )}
                      >
                        {user.role.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground py-4">
                      {formatDate(user.createdAt)}
                    </TableCell>
                    <TableCell className="py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            aria-label="User actions"
                            className="size-8"
                            size="icon"
                            variant="ghost"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              setPendingAction({
                                type: "role-change",
                                nextRole: "user",
                                userEmail: user.email,
                                userId: user._id,
                              })
                            }
                          >
                            Set as User
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setPendingAction({
                                type: "role-change",
                                nextRole: "staff",
                                userEmail: user.email,
                                userId: user._id,
                              })
                            }
                          >
                            Set as Staff
                          </DropdownMenuItem>
                          {!isRoleLoading && myRole === "super_admin" && (
                            <DropdownMenuItem
                              onClick={() =>
                                setPendingAction({
                                  type: "role-change",
                                  nextRole: "super_admin",
                                  userEmail: user.email,
                                  userId: user._id,
                                })
                              }
                            >
                              <Sparkles className="size-4" />
                              Set as Super Admin
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            setPendingAction(null);
          }
        }}
        open={pendingAction !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmationTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmationDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmitting}
              onClick={async () => {
                if (!pendingAction || isSubmitting) {
                  return;
                }

                setIsSubmitting(true);

                try {
                  if (pendingAction.type === "bootstrap") {
                    await handleBootstrapSuperAdmin();
                    return;
                  }

                  await handleRoleChange(
                    pendingAction.userId,
                    pendingAction.nextRole
                  );
                } finally {
                  setIsSubmitting(false);
                  setPendingAction(null);
                }
              }}
            >
              {isSubmitting ? "Saving..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
