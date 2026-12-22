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
import { createLatest } from "@/lib/latest";
import { getRolePresentation } from "@/lib/roles";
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
  return getRolePresentation(normalizeFlikRole(role)).label;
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

/** Ties an input to its error line, for screen readers. */
function errorProps(id: string, error?: string | null) {
  return error
    ? { "aria-describedby": `${id}-error`, "aria-invalid": true as const }
    : {};
}

function FieldError({ error, id }: { error?: string | null; id: string }) {
  return error ? (
    <p className="text-body-sm text-danger" id={`${id}-error`}>
      {error}
    </p>
  ) : null;
}

function createFormErrors(form: { email: string; name: string }) {
  return {
    name: form.name.trim() ? undefined : "Add their name.",
    email: form.email.trim() ? undefined : "Add their email.",
  };
}

function focusField(id: string) {
  document.querySelector<HTMLElement>(`#${id}`)?.focus();
}

export function AuthAdminConsole() {
  const adminApi = useMemo(() => authClient.admin as AdminApi, []);
  const syncMyBetterAuthRole = useMutation(api.profiles.syncMyBetterAuthRole);
  const mirrorProfileRole = useMutation(api.profiles.updateUserRole);
  const inviteToRole = useMutation(api.profiles.inviteToRole);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [loadedSessions, setLoadedSessions] = useState<{
    sessions: AdminSession[];
    userId: string | null;
  }>({ sessions: [], userId: null });
  // Never another account's sessions, even while this one's are loading.
  const sessions =
    loadedSessions.userId === selectedUserId ? loadedSessions.sessions : [];
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [debouncedSearchValue, setDebouncedSearchValue] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const selectedUserIdRef = useRef(selectedUserId);
  const [latestUsers] = useState(createLatest);
  const [latestSessions] = useState(createLatest);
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
  const [createErrors, setCreateErrors] = useState<{
    email?: string;
    name?: string;
  }>({});
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [banReason, setBanReason] = useState("");

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, users]
  );

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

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
    const isLatest = latestUsers.next();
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
      // A newer search has started, so this answer is out of date.
      if (!isLatest()) {
        return;
      }

      if (result.error) {
        toast.error(
          result.error.message || "We couldn’t load accounts. Try again."
        );
        return;
      }

      const nextUsers = result.data?.users ?? [];
      setUsers(nextUsers);
      setSelectedUserId((current) => current ?? nextUsers[0]?.id ?? null);
    } finally {
      if (isLatest()) {
        setLoading(false);
      }
    }
  }, [adminApi, debouncedSearchValue, latestUsers]);

  const refreshSessions = useCallback(
    async (userId = selectedUserId) => {
      // Another account was picked while an action on this one finished.
      if (!userId || userId !== selectedUserIdRef.current) {
        return;
      }

      const isLatest = latestSessions.next();
      const result = await adminApi.listUserSessions({ userId });
      if (!isLatest()) {
        return;
      }
      if (result.error) {
        toast.error(
          result.error.message || "We couldn’t load sessions. Try again."
        );
        return;
      }

      setLoadedSessions({ sessions: result.data?.sessions ?? [], userId });
    },
    [adminApi, latestSessions, selectedUserId]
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

  const createUser = () => {
    const errors = createFormErrors(createForm);
    setCreateErrors(errors);
    if (errors.name || errors.email) {
      focusField(errors.name ? "create-name" : "create-email");
      return;
    }
    ask({
      actionLabel: "Add account",
      description:
        createForm.role === "user"
          ? `Add ${createForm.email} as a user.`
          : `Add ${createForm.email} and invite them as ${getRoleLabel(
              createForm.role
            ).toLowerCase()}. They get the role once they confirm their email and log in.`,
      title: "Add this account?",
      run: async () => {
        await runAdminAction(async () => {
          // The role itself comes from an invite, so the sign-in record and
          // the Flik profile always say the same thing.
          const created = await adminApi.createUser({
            email: createForm.email.trim(),
            name: createForm.name.trim(),
            password: createForm.password || undefined,
            role: "user",
          });
          if (!created.error && createForm.role !== "user") {
            try {
              await inviteToRole({
                email: createForm.email.trim(),
                role: createForm.role,
              });
            } catch {
              return {
                error: {
                  message:
                    "The account was added, but not the invite. Invite them from the team page.",
                },
              };
            }
          }
          return created;
        }, "Account added");
      },
    });
  };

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
      "Name and email saved",
      selectedUser.id
    );
  };

  const setRole = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Change role",
      description: `${selectedUser.email} becomes ${getRoleLabel(roleForm).toLowerCase()}.`,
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
      actionLabel: "Ban account",
      description: `${selectedUser.email} can’t log in until you lift the ban.`,
      title: "Ban this account?",
      run: async () => {
        await runAdminAction(
          () =>
            adminApi.banUser({
              banReason: banReason.trim() || undefined,
              userId: selectedUser.id,
            }),
          "Account banned",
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
      "Ban lifted",
      selectedUser.id
    );
  };

  const setUserPassword = () => {
    if (!selectedUser) {
      return;
    }
    if (!password) {
      setPasswordError("Type the new password first.");
      focusField("new-password");
      return;
    }
    setPasswordError(null);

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
      actionLabel: "Log in as them",
      description: `You’ll be logged in as ${selectedUser.email} until you stop. A bar at the top lets you switch back.`,
      title: "Log in as this account?",
      run: async () => {
        await runAdminAction(
          () => adminApi.impersonateUser({ userId: selectedUser.id }),
          "You’re logged in as them",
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
      actionLabel: "Delete account",
      description: `${selectedUser.email} and their sign-in go for good. This can’t be undone.`,
      title: "Delete this account?",
      run: async () => {
        await runAdminAction(
          () => adminApi.removeUser({ userId: selectedUser.id }),
          "Account deleted",
          selectedUser.id
        );
        setSelectedUserId(null);
      },
    });
  };

  const revokeSession = (session: AdminSession) =>
    ask({
      actionLabel: "Log out",
      description: `This logs them out of the session started ${formatDate(session.createdAt)}.`,
      title: "Log out this session?",
      run: async () => {
        await runAdminAction(
          () => adminApi.revokeUserSession({ sessionToken: session.token }),
          "Logged out",
          session.userId
        );
      },
    });

  const revokeAllSessions = () => {
    if (!selectedUser) {
      return;
    }

    ask({
      actionLabel: "Log out everywhere",
      description: `${selectedUser.email} gets logged out on every device.`,
      title: "Log out everywhere?",
      run: async () => {
        await runAdminAction(
          () => adminApi.revokeUserSessions({ userId: selectedUser.id }),
          "Logged out everywhere",
          selectedUser.id
        );
      },
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <Card className="self-start" padding="none">
        <div className="border-border/30 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <h2 className="text-title-3">Accounts</h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                aria-label="Search accounts by email"
                className="h-9 w-52 pl-9"
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="name@example.com…"
                value={searchValue}
              />
            </div>
            <Button
              className="min-h-11 sm:min-h-9"
              disabled={loading}
              onClick={refreshUsers}
              size="sm"
              variant="quiet"
            >
              <AnimatedIcon
                className="size-4"
                icon={RefreshCw}
                movement="spin"
              />
              Refresh
            </Button>
          </div>
        </div>
        {users.length === 0 ? (
          <p
            className="text-body-sm text-muted-foreground px-5 py-10 text-center text-pretty"
            role="status"
          >
            {loading ? "Loading accounts…" : "No accounts match that search."}
          </p>
        ) : (
          <ul className="divide-border/30 divide-y">
            {users.map((user) => {
              const role = getRolePresentation(normalizeFlikRole(user.role));
              return (
                <li key={user.id}>
                  <button
                    aria-pressed={user.id === selectedUserId}
                    className="hover:bg-muted/60 aria-pressed:bg-muted focus-visible:ring-ring grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                    onClick={() => setSelectedUserId(user.id)}
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="text-body-sm block truncate font-medium">
                        {user.name || "No name"}
                      </span>
                      <span className="text-caption text-muted-foreground block truncate">
                        {user.email}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {user.banned ? (
                        <Badge variant="destructive">Banned</Badge>
                      ) : null}
                      <Badge variant={role.badgeVariant}>{role.label}</Badge>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <h2 className="text-title-3">
            {selectedUser ? selectedUser.name || selectedUser.email : "Account"}
          </h2>
          {selectedUser ? (
            <div className="flex flex-col gap-5">
              <div className="grid gap-2">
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
                <Button
                  className="min-h-11 sm:min-h-9"
                  onClick={updateUser}
                  variant="quiet"
                >
                  Save name and email
                </Button>
              </div>

              <div className="grid gap-2">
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
                <Button
                  className="min-h-11 sm:min-h-9"
                  onClick={setRole}
                  variant="quiet"
                >
                  Change role
                </Button>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  {...errorProps("new-password", passwordError)}
                  autoComplete="new-password"
                  id="new-password"
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setPasswordError(null);
                  }}
                  type="password"
                  value={password}
                />
                <FieldError error={passwordError} id="new-password" />
                <Button
                  className="min-h-11 sm:min-h-9"
                  onClick={setUserPassword}
                  variant="quiet"
                >
                  <KeyRound aria-hidden className="size-4" />
                  Set password
                </Button>
              </div>

              {selectedUser.banned ? (
                <div className="grid gap-2">
                  <p className="text-body-sm text-muted-foreground">
                    Banned
                    {selectedUser.banReason
                      ? `: ${selectedUser.banReason}`
                      : ""}
                    .
                  </p>
                  <Button
                    className="min-h-11 sm:min-h-9"
                    onClick={unbanUser}
                    variant="quiet"
                  >
                    Lift the ban
                  </Button>
                </div>
              ) : (
                <div className="grid gap-2">
                  <Label htmlFor="ban-reason">Reason for a ban</Label>
                  <Textarea
                    id="ban-reason"
                    onChange={(event) => setBanReason(event.target.value)}
                    placeholder="A chargeback or a policy breach…"
                    value={banReason}
                  />
                  <Button
                    className="min-h-11 sm:min-h-9"
                    onClick={banUser}
                    variant="destructive"
                  >
                    <Ban aria-hidden className="size-4" />
                    Ban this account
                  </Button>
                </div>
              )}

              <div className="border-border flex flex-col gap-2 border-t pt-4">
                <Button
                  className="min-h-11 sm:min-h-9"
                  onClick={impersonateUser}
                  variant="quiet"
                >
                  Log in as this account
                </Button>
                <Button
                  className="min-h-11 sm:min-h-9"
                  onClick={removeUser}
                  variant="destructive"
                >
                  <Trash2 aria-hidden className="size-4" />
                  Delete this account
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-body-sm text-muted-foreground text-pretty">
              Pick an account from the list to manage it.
            </p>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-title-3">Sessions</h2>
            <Button
              className="min-h-11 sm:min-h-8"
              disabled={!selectedUser || sessions.length === 0}
              onClick={revokeAllSessions}
              size="sm"
              variant="quiet"
            >
              Log out everywhere
            </Button>
          </div>
          {sessions.length === 0 ? (
            <p className="text-body-sm text-muted-foreground text-pretty">
              {selectedUser
                ? "Not logged in anywhere right now."
                : "Pick an account to see where it’s logged in."}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sessions.map((session) => (
                <li
                  className="border-border flex items-center justify-between gap-3 rounded-lg border p-3"
                  key={session.id}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="text-body-sm font-medium">
                      Started {formatDate(session.createdAt)}
                    </span>
                    <span className="text-caption text-muted-foreground">
                      Ends {formatDate(session.expiresAt)}
                      {session.impersonatedBy ? " · Opened by an admin" : ""}
                    </span>
                  </div>
                  <Button
                    className="min-h-11 sm:min-h-8"
                    onClick={() => revokeSession(session)}
                    size="sm"
                    variant="quiet"
                  >
                    Log out
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-title-3">Add an account</h2>
          <div className="grid gap-2">
            <Label htmlFor="create-name">Name</Label>
            <Input
              {...errorProps("create-name", createErrors.name)}
              id="create-name"
              onChange={(event) => {
                setCreateForm((form) => ({
                  ...form,
                  name: event.target.value,
                }));
                setCreateErrors(({ name: _cleared, ...rest }) => rest);
              }}
              value={createForm.name}
            />
            <FieldError error={createErrors.name} id="create-name" />
            <Label htmlFor="create-email">Email</Label>
            <Input
              {...errorProps("create-email", createErrors.email)}
              id="create-email"
              onChange={(event) => {
                setCreateForm((form) => ({
                  ...form,
                  email: event.target.value,
                }));
                setCreateErrors(({ email: _cleared, ...rest }) => rest);
              }}
              type="email"
              value={createForm.email}
            />
            <FieldError error={createErrors.email} id="create-email" />
            <Label htmlFor="create-password">Temporary password</Label>
            <Input
              autoComplete="new-password"
              id="create-password"
              onChange={(event) =>
                setCreateForm((form) => ({
                  ...form,
                  password: event.target.value,
                }))
              }
              type="password"
              value={createForm.password}
            />
            <Label htmlFor="create-role">Role</Label>
            <Select
              onValueChange={(value) =>
                setCreateForm((form) => ({
                  ...form,
                  role: value as FlikRole,
                }))
              }
              value={createForm.role}
            >
              <SelectTrigger id="create-role">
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
            <Button className="min-h-11 sm:min-h-9" onClick={createUser}>
              <Shield aria-hidden className="size-4" />
              Add account
            </Button>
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
