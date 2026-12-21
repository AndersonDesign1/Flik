"use client";

import { CircleNotchIcon as Loader } from "@phosphor-icons/react/ssr";
import type { ChangeEvent, FormEvent } from "react";
import { useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsDemo } from "@/hooks/use-is-demo";
import { getInitials, useProfileSettings } from "@/hooks/use-profile-settings";

type Settings = ReturnType<typeof useProfileSettings>;

const MIN_PASSWORD = 8;

function SectionHeading({ text, title }: { text: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-title-3">{title}</h2>
      <p className="text-body-sm text-muted-foreground text-pretty">{text}</p>
    </div>
  );
}

function Spinner({ show }: { show: boolean }) {
  return show ? <Loader aria-hidden className="size-4 animate-spin" /> : null;
}

function PhotoCard({ settings }: { settings: Settings }) {
  const { fullName, isUploadingAvatar, profile, removeAvatar, user } = settings;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDemo = useIsDemo();
  const photo = profile?.avatarUrl ?? user?.image ?? undefined;
  const name = fullName || user?.name || "Your account";

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await settings.uploadAvatar(file);
    }
    event.target.value = "";
  };

  return (
    <Card className="flex flex-col gap-5">
      <SectionHeading
        text="Shown in your sidebar and account menu."
        title="Profile photo"
      />
      <div className="flex flex-wrap items-center gap-4">
        <Avatar size="lg">
          {photo ? <AvatarImage alt="" src={photo} /> : null}
          <AvatarFallback tone="brand">{getInitials(name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-body-sm truncate font-medium">{name}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              aria-busy={isUploadingAvatar}
              disabled={isUploadingAvatar || isDemo}
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
            >
              <Spinner show={isUploadingAvatar} />
              {photo ? "Change photo" : "Upload photo"}
            </Button>
            {photo ? (
              <Button
                disabled={isUploadingAvatar || isDemo}
                onClick={removeAvatar}
                variant="ghost"
              >
                Remove
              </Button>
            ) : null}
          </div>
          {isDemo ? (
            <p className="text-caption text-muted-foreground text-pretty">
              Photos can’t change in the demo.
            </p>
          ) : null}
        </div>
        <input
          accept="image/*"
          aria-label="Choose a profile photo"
          className="sr-only"
          onChange={onFile}
          ref={fileInputRef}
          tabIndex={-1}
          type="file"
        />
      </div>
    </Card>
  );
}

function DetailsCard({ settings }: { settings: Settings }) {
  const save = async (event: FormEvent) => {
    event.preventDefault();
    await settings.saveProfile();
  };

  return (
    <Card>
      <form className="flex flex-col gap-5" noValidate onSubmit={save}>
        <SectionHeading
          text="Your name and how to reach you."
          title="Your details"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="first-name">First name</Label>
            <Input
              autoComplete="given-name"
              id="first-name"
              name="firstName"
              onChange={(event) => settings.setFirstName(event.target.value)}
              value={settings.firstName}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="last-name">Last name</Label>
            <Input
              autoComplete="family-name"
              id="last-name"
              name="lastName"
              onChange={(event) => settings.setLastName(event.target.value)}
              value={settings.lastName}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            aria-describedby="email-note"
            id="email"
            readOnly
            type="email"
            value={settings.user?.email ?? ""}
          />
          <p
            className="text-caption text-muted-foreground text-pretty"
            id="email-note"
          >
            You sign in with this email, so it can’t be changed here.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              autoComplete="tel"
              id="phone"
              inputMode="tel"
              name="phone"
              onChange={(event) => settings.setPhone(event.target.value)}
              placeholder="+234 801 234 5678…"
              type="tel"
              value={settings.phone}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              autoComplete="address-level2"
              id="location"
              name="location"
              onChange={(event) => settings.setLocation(event.target.value)}
              placeholder="Lagos, Nigeria…"
              value={settings.location}
            />
          </div>
        </div>
        <div>
          <Button
            aria-busy={settings.isSavingProfile}
            disabled={settings.isSavingProfile}
            type="submit"
          >
            <Spinner show={settings.isSavingProfile} />
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

interface PasswordDraft {
  confirm: string;
  current: string;
  next: string;
}

type PasswordErrors = Partial<Record<keyof PasswordDraft, string>>;

const EMPTY_PASSWORDS: PasswordDraft = { confirm: "", current: "", next: "" };

/** Mirrors the checks the hook makes, so mistakes show beside the field. */
function checkPasswords(draft: PasswordDraft): PasswordErrors {
  const errors: PasswordErrors = {};
  if (!draft.current.trim()) {
    errors.current = "Enter your current password.";
  }
  if (draft.next.trim().length < MIN_PASSWORD) {
    errors.next = `Use at least ${MIN_PASSWORD} characters.`;
  }
  if (draft.confirm.trim() !== draft.next.trim()) {
    errors.confirm = "This doesn’t match your new password.";
  }
  return errors;
}

const PASSWORD_FIELDS: {
  autoComplete: string;
  id: keyof PasswordDraft;
  label: string;
  name: string;
}[] = [
  {
    autoComplete: "current-password",
    id: "current",
    label: "Current password",
    name: "currentPassword",
  },
  {
    autoComplete: "new-password",
    id: "next",
    label: "New password",
    name: "newPassword",
  },
  {
    autoComplete: "new-password",
    id: "confirm",
    label: "Confirm new password",
    name: "confirmPassword",
  },
];

function PasswordCard({ settings }: { settings: Settings }) {
  const [draft, setDraft] = useState<PasswordDraft>(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  if (!settings.canChangePassword) {
    return (
      <Card>
        <SectionHeading
          text="You sign in with Google or GitHub, so your password lives there."
          title="Password"
        />
      </Card>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = checkPasswords(draft);
    setErrors(found);
    const first = PASSWORD_FIELDS.find((field) => found[field.id]);
    if (first) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`#password-${first.id}`)
        ?.focus();
      return;
    }
    const changed = await settings.changePassword({
      confirmPassword: draft.confirm,
      currentPassword: draft.current,
      newPassword: draft.next,
    });
    if (changed) {
      setDraft(EMPTY_PASSWORDS);
    }
  };

  return (
    <Card>
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={submit}
        ref={formRef}
      >
        <SectionHeading
          text="Changing it signs you out on your other devices."
          title="Password"
        />
        {PASSWORD_FIELDS.map((field) => {
          const error = errors[field.id];
          const errorId = `password-${field.id}-error`;
          return (
            <div className="flex flex-col gap-2" key={field.id}>
              <Label htmlFor={`password-${field.id}`}>{field.label}</Label>
              <PasswordInput
                aria-describedby={error ? errorId : undefined}
                aria-invalid={error ? true : undefined}
                autoComplete={field.autoComplete}
                id={`password-${field.id}`}
                name={field.name}
                onChange={(event) => {
                  const { value } = event.target;
                  setDraft((current) => ({ ...current, [field.id]: value }));
                  setErrors((current) => ({
                    ...current,
                    [field.id]: undefined,
                  }));
                }}
                value={draft[field.id]}
              />
              {/* Kept in the page so screen readers hear an error arrive. */}
              <p
                aria-live="polite"
                className="text-body-sm text-danger empty:hidden"
                id={errorId}
              >
                {error}
              </p>
            </div>
          );
        })}
        <div>
          <Button
            aria-busy={settings.isChangingPassword}
            disabled={settings.isChangingPassword}
            type="submit"
            variant="outline"
          >
            <Spinner show={settings.isChangingPassword} />
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const settings = useProfileSettings();

  if (!(settings.isProfileReady && settings.user)) {
    return (
      <div aria-busy className="flex max-w-2xl flex-col gap-6">
        <span className="sr-only" role="status">
          Loading your profile…
        </span>
        <Skeleton className="h-36" />
        <Skeleton className="h-96" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PhotoCard settings={settings} />
      <DetailsCard settings={settings} />
      <PasswordCard settings={settings} />
    </div>
  );
}
