"use client";

import {
  ProhibitIcon as Ban,
  KeyIcon as KeyRound,
  ArrowClockwiseIcon as RefreshCw,
  MagnifyingGlassIcon as Search,
  ShieldIcon as Shield,
  TrashIcon as Trash2,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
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
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";
import { api } from "../../../convex/_generated/api";

type FlikRole = "user" | "staff" | "super_admin";

interface AdminUser {
  banned?: boolean | null;
  banReason?: string | null;
  email: string;
  id: string;
  name: string;
  role?: string | string[] | null;
}

interface AdminSession {
  createdAt: Date | string;
  expiresAt: Date | string;
  id: string;
  impersonatedBy?: string | null;
  token: string;
  userId: string;
}

interface ApiResult<T> {
  data?: T | null;
  error?: { message?: string } | null;
}

interface AdminApi {
  banUser: (input: {
    userId: string;
    banReason?: string;
  }) => Promise<ApiResult<{ user: AdminUser }>>;
  createUser: (input: {
    email: string;
    name: string;
    password?: string;
    role?: FlikRole;
  }) => Promise<ApiResult<{ user: AdminUser }>>;
  impersonateUser: (input: {
    userId: string;
  }) => Promise<ApiResult<{ user: AdminUser }>>;
  listUserSessions: (input: {
    userId: string;
  }) => Promise<ApiResult<{ sessions: AdminSession[] }>>;
  listUsers: (input: {
    query?: {
      limit?: number;
      offset?: number;
      searchField?: "email" | "name";
      searchOperator?: "contains";
      searchValue?: string;
      sortBy?: string;
      sortDirection?: "asc" | "desc";
    };
  }) => Promise<ApiResult<{ total: number; users: AdminUser[] }>>;
  removeUser: (input: {
    userId: string;
  }) => Promise<ApiResult<{ success: boolean }>>;
  revokeUserSession: (input: {
    sessionToken: string;
  }) => Promise<ApiResult<{ success: boolean }>>;
  revokeUserSessions: (input: {
    userId: string;
  }) => Promise<ApiResult<{ success: boolean }>>;
  setRole: (input: {
    userId: string;
    role: FlikRole;
  }) => Promise<ApiResult<{ user: AdminUser }>>;
  setUserPassword: (input: {
    userId: string;
    newPassword: string;
  }) => Promise<ApiResult<{ status: boolean }>>;
  unbanUser: (input: {
    userId: string;
  }) => Promise<ApiResult<{ user: AdminUser }>>;
  updateUser: (input: {
    userId: string;
    data: { email?: string; name?: string };
  }) => Promise<ApiResult<AdminUser>>;
}

interface Confirmation {
  actionLabel: string;
  description: string;
  run: () => Promise<void>;
  title: string;
}

const roles: FlikRole[] = ["user", "staff", "super_admin"];

function getRoleLabel(role?: string | string[] | null) {
  const value = Array.isArray(role) ? role.join(", ") : role || "user";
  return value.replaceAll("_", " ");
}

function isFlikRole(value: unknown): value is FlikRole {
  return typeof value === "string" && roles.includes(value as FlikRole);
}

function normalizeFlikRole(role?: string | string[] | null): FlikRole {
  const value = Array.isArray(role) ? role[0] : role;
  return isFlikRole(value) ? value : "user";
}

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function AuthAdminConsole() {
  const adminApi = useMemo(() => authClient.admin as AdminApi, []);
  const syncMyBetterAuthRole = useMutation(api.profiles.syncMyBetterAuthRole);
  const mirrorProfileRole = useMutation(api.profiles.updateUserRole);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [debouncedSearchValue, setDebouncedSearchValue] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const inFlightRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState({
    email: "",
    name: "",
    password: "",
    role: "user" as FlikRole,
  });
  const [updateForm, setUpdateForm] = useState({ email: "", name: "" });
  const [roleForm, setRoleForm] = useState<FlikRole>("user");
  const [password, setPassword] = useState("");
  const [banReason, setBanReason] = useState("");

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, users]
  );

  // Sync the admin's role once on mount so the admin API accepts our requests.
  useEffect(() => {
    void syncMyBetterAuthRole({});
  }, [syncMyBetterAuthRole]);

  // Debounce search input so we only fire once the user stops typing.
  useEffect(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearchValue(searchValue);
    }, 300);
    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchValue]);

  const refreshUsers = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    setLoading(true);
    try {
      const result = await adminApi.listUsers({
        query: {
          limit: 100,
          offset: 0,
          searchField: debouncedSearchValue.trim() ? "email" : undefined,
          searchOperator: debouncedSearchValue.trim() ? "contains" : undefined,
          searchValue: debouncedSearchValue.trim() || undefined,
          sortBy: "createdAt",
          sortDirection: "desc",
        },
      });

      if (result.error) {
        toast.error(result.error.message || "Could not load users");
        return;
      }

      const nextUsers = result.data?.users ?? [];
      setUsers(nextUsers);
      setSelectedUserId((current) => current ?? nextUsers[0]?.id ?? null);
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }, [adminApi, debouncedSearchValue]);

  const refreshSessions = useCallback(
    async (userId = selectedUserId) => {
      if (!userId) {
        setSessions([]);
        return;
      }

      const result = await adminApi.listUserSessions({ userId });
      if (result.error) {
        toast.error(result.error.message || "Could not load sessions");
        return;
      }

      setSessions(result.data?.sessions ?? []);
    },
    [adminApi, selectedUserId]
  );

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  useEffect(() => {
    if (!selectedUser) {
      return;
    }

    setUpdateForm({ email: selectedUser.email, name: selectedUser.name });
    setRoleForm(normalizeFlikRole(selectedUser.role));
    refreshSessions(selectedUser.id);
  }, [refreshSessions, selectedUser]);

  const runAdminAction = async (
    action: () => Promise<ApiResult<unknown> | undefined>,
    successMessage: string,
    targetUserId = selectedUserId
  ) => {
    const result = await action();
    if (result?.error) {
      toast.error(result.error.message || "Action failed");
      return;
    }

    toast.success(successMessage);
    await refreshUsers();
    await refreshSessions(targetUserId);
  };

  const ask = (nextConfirmation: Confirmation) => {
    setConfirmation(nextConfirmation);
  };

  const createUser = () =>
    ask({
      actionLabel: "Create user",
      description: `Create ${createForm.email} with the ${getRoleLabel(
        createForm.role
      )} role.`,
      title: "Create this user?",
      run: async () => {
        await runAdminAction(
          () =>
            adminApi.createUser({
              email: createForm.email.trim(),
              name: createForm.name.trim(),
              password: createForm.password || undefined,
              role: createForm.role,
            }),
          "User created"
        );
      },
    });

  const updateUser = async () => {
    if (!selectedUser) {
      return;
    }

    await runAdminAction(
      () =>
        adminApi.updateUser({
          data: {
            email: updateForm.email.trim(),
            name: updateForm.name.trim(),
          },
          userId: selectedUser.id,
        }),
      "User updated",
      selectedUser.id
    );
  };

  const setRole = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Set role",
      description: `Set ${selectedUser.email} to ${getRoleLabel(roleForm)}. This updates the Convex profile and mirrors the role to Better Auth.`,
      title: "Change this role?",
      run: async () => {
        await runAdminAction(
          async () => {
            const success = await mirrorProfileRole({
              role: roleForm,
              userId: selectedUser.id,
            });
            return success
              ? undefined
              : {
                  error: {
                    message: "We couldn't change this role. Try again.",
                  },
                };
          },
          "Role updated",
          selectedUser.id
        );
      },
    });
  };

  const banUser = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Ban user",
      description: `Ban ${selectedUser.email}. They will not be able to sign in while banned.`,
      title: "Ban this user?",
      run: async () => {
        await runAdminAction(
          () =>
            adminApi.banUser({
              banReason: banReason.trim() || undefined,
              userId: selectedUser.id,
            }),
          "User banned",
          selectedUser.id
        );
      },
    });
  };

  const unbanUser = async () => {
    if (!selectedUser) {
      return;
    }

    await runAdminAction(
      () => adminApi.unbanUser({ userId: selectedUser.id }),
      "User unbanned",
      selectedUser.id
    );
  };

  const setUserPassword = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Set password",
      description: `Replace the password for ${selectedUser.email}.`,
      title: "Set a new password?",
      run: async () => {
        await runAdminAction(
          () =>
            adminApi.setUserPassword({
              newPassword: password,
              userId: selectedUser.id,
            }),
          "Password updated",
          selectedUser.id
        );
        setPassword("");
      },
    });
  };

  const impersonateUser = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Impersonate",
      description: `Start a temporary impersonation session for ${selectedUser.email}.`,
      title: "Impersonate this user?",
      run: async () => {
        await runAdminAction(
          () => adminApi.impersonateUser({ userId: selectedUser.id }),
          "Impersonation started",
          selectedUser.id
        );
      },
    });
  };

  const removeUser = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Delete user",
      description: `Delete ${selectedUser.email}. This action is destructive.`,
      title: "Delete this user?",
      run: async () => {
        await runAdminAction(
          () => adminApi.removeUser({ userId: selectedUser.id }),
          "User deleted",
          selectedUser.id
        );
        setSelectedUserId(null);
      },
    });
  };

  const revokeSession = (session: AdminSession) =>
    ask({
      actionLabel: "Revoke session",
      description: `Revoke the session created ${formatDate(session.createdAt)}.`,
      title: "Revoke this session?",
      run: async () => {
        await runAdminAction(
          () => adminApi.revokeUserSession({ sessionToken: session.token }),
          "Session revoked",
          session.userId
        );
      },
    });

  const revokeAllSessions = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Revoke all",
      description: `Sign ${selectedUser.email} out everywhere.`,
      title: "Revoke all sessions?",
      run: async () => {
        await runAdminAction(
          () => adminApi.revokeUserSessions({ userId: selectedUser.id }),
          "All sessions revoked",
          selectedUser.id
        );
      },
    });
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card className="overflow-hidden p-0">
        <div className="border-border/30 flex flex-col gap-3 border-b p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="pl-9"
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search by email"
              value={searchValue}
            />
          </div>
          <Button disabled={loading} onClick={refreshUsers} variant="outline">
            <AnimatedIcon className="size-4" icon={RefreshCw} movement="spin" />
            Refresh
          </Button>
        </div>
        <div className="divide-border/30 divide-y">
          {users.map((user) => (
            <button
              className="hover:bg-muted/60 data-[selected=true]:bg-muted grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 text-left transition"
              data-selected={user.id === selectedUserId}
              key={user.id}
              onClick={() => setSelectedUserId(user.id)}
              type="button"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {user.name || "Unnamed user"}
                </span>
                <span className="text-muted-foreground block truncate text-xs">
                  {user.email}
                </span>
              </span>
              <span className="flex items-center gap-2">
                {user.banned ? (
                  <Badge variant="destructive">Banned</Badge>
                ) : null}
                <Badge variant="secondary">{getRoleLabel(user.role)}</Badge>
              </span>
            </button>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <Card className="p-4">
          <h3 className="text-base font-semibold">Create User</h3>
          <div className="mt-4 grid gap-3">
            <Input
              onChange={(event) =>
                setCreateForm((form) => ({ ...form, name: event.target.value }))
              }
              placeholder="Name"
              value={createForm.name}
            />
            <Input
              onChange={(event) =>
                setCreateForm((form) => ({
                  ...form,
                  email: event.target.value,
                }))
              }
              placeholder="Email"
              type="email"
              value={createForm.email}
            />
            <Input
              onChange={(event) =>
                setCreateForm((form) => ({
                  ...form,
                  password: event.target.value,
                }))
              }
              placeholder="Temporary password"
              type="password"
              value={createForm.password}
            />
            <Select
              onValueChange={(value) =>
                setCreateForm((form) => ({
                  ...form,
                  role: value as FlikRole,
                }))
              }
              value={createForm.role}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {getRoleLabel(role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={createUser}>
              <Shield className="size-4" />
              Create
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-base font-semibold">Selected User</h3>
          {selectedUser ? (
            <div className="mt-4 grid gap-4">
              <div className="grid gap-3">
                <Label htmlFor="update-name">Name</Label>
                <Input
                  id="update-name"
                  onChange={(event) =>
                    setUpdateForm((form) => ({
                      ...form,
                      name: event.target.value,
                    }))
                  }
                  value={updateForm.name}
                />
                <Label htmlFor="update-email">Email</Label>
                <Input
                  id="update-email"
                  onChange={(event) =>
                    setUpdateForm((form) => ({
                      ...form,
                      email: event.target.value,
                    }))
                  }
                  type="email"
                  value={updateForm.email}
                />
                <Button onClick={updateUser} variant="outline">
                  Update user
                </Button>
              </div>

              <div className="grid gap-3">
                <Label htmlFor="update-role">Role</Label>
                <Select
                  onValueChange={(value) => setRoleForm(value as FlikRole)}
                  value={roleForm}
                >
                  <SelectTrigger id="update-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {getRoleLabel(role)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={setRole} variant="outline">
                  Set role
                </Button>
              </div>

              <div className="grid gap-3">
                <Label htmlFor="ban-reason">Ban reason</Label>
                <Textarea
                  id="ban-reason"
                  onChange={(event) => setBanReason(event.target.value)}
                  placeholder="Policy violation, chargeback risk, etc."
                  value={banReason}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={banUser} variant="destructive">
                    <Ban className="size-4" />
                    Ban
                  </Button>
                  <Button onClick={unbanUser} variant="outline">
                    Unban
                  </Button>
                </div>
              </div>

              <div className="grid gap-3">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  value={password}
                />
                <Button onClick={setUserPassword} variant="outline">
                  <KeyRound className="size-4" />
                  Set password
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button onClick={impersonateUser} variant="outline">
                  Impersonate
                </Button>
                <Button onClick={removeUser} variant="destructive">
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 text-sm">
              Select a user to manage their account.
            </p>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold">Sessions</h3>
            <Button
              disabled={!selectedUser}
              onClick={revokeAllSessions}
              size="sm"
              variant="outline"
            >
              Revoke all
            </Button>
          </div>
          <div className="mt-4 grid gap-2">
            {sessions.map((session) => (
              <div
                className="border-border/60 rounded-md border p-3 text-sm"
                key={session.id}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate font-medium">{session.id}</span>
                  <Button
                    onClick={() => revokeSession(session)}
                    size="sm"
                    variant="outline"
                  >
                    Revoke
                  </Button>
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  Expires {formatDate(session.expiresAt)}
                </p>
                {session.impersonatedBy ? (
                  <Badge className="mt-2" variant="warning">
                    Impersonated
                  </Badge>
                ) : null}
              </div>
            ))}
            {sessions.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No active sessions found.
              </p>
            ) : null}
          </div>
        </Card>
      </div>

      <AlertDialog
        onOpenChange={(open) => {
          if (isConfirming) {
            return;
          }
          if (!open) {
            setConfirmation(null);
          }
        }}
        open={Boolean(confirmation)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmation?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isConfirming}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isConfirming}
              onClick={async (event) => {
                event.preventDefault();
                if (!(confirmation && !isConfirming)) {
                  return;
                }

                setIsConfirming(true);
                try {
                  await confirmation.run();
                  setConfirmation(null);
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Action failed"
                  );
                } finally {
                  setIsConfirming(false);
                }
              }}
            >
              {isConfirming ? (
                <span className="size-3 animate-spin rounded-full border border-current border-t-transparent" />
              ) : null}
              {confirmation?.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
