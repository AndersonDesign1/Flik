"use client";

import {
  CameraIcon as Camera,
  EnvelopeSimpleIcon as Mail,
  MapPinIcon as MapPin,
  PhoneIcon as Phone,
  UserIcon as User,
} from "@phosphor-icons/react/ssr";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { getInitials, useProfileSettings } from "@/hooks/use-profile-settings";

export default function ProfilePage() {
  const {
    user,
    profile,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    phone,
    setPhone,
    location,
    setLocation,
    fullName,
    isProfileReady,
    isSavingProfile,
    saveProfile,
    isUploadingAvatar,
    uploadAvatar,
    removeAvatar,
    isChangingPassword,
    canChangePassword,
    changePassword,
  } = useProfileSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handlePasswordSubmit = async () => {
    const changed = await changePassword({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (changed) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleAvatarFileChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadAvatar(file);
    event.target.value = "";
  };

  return (
    <div className="flex-1 space-y-6">
      <div>
        <h2 className="text-foreground text-lg font-semibold">Profile</h2>
        <p className="text-muted-foreground text-sm">
          Manage your personal information and preferences.
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        <Card>
          <div className="border-border/30 border-b px-5 py-4">
            <h3 className="text-foreground text-sm font-semibold">
              Profile Picture
            </h3>
            <p className="text-muted-foreground mt-0.5 text-xs">
              This will be displayed on your profile.
            </p>
          </div>
          <div className="flex items-center gap-6 p-5">
            <div className="relative">
              <Avatar className="size-20">
                <AvatarImage
                  alt="Profile"
                  src={profile?.avatarUrl ?? user?.image ?? ""}
                />
                <AvatarFallback className="bg-gradient-to-br from-amber-400 to-orange-500 text-lg text-white">
                  {getInitials(fullName || user?.name)}
                </AvatarFallback>
              </Avatar>
              <button
                className="border-border bg-background hover:bg-muted absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full border shadow-sm transition-colors"
                disabled={isUploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                type="button"
              >
                <Camera className="text-foreground size-3.5" />
              </button>
              <input
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFileChange}
                ref={fileInputRef}
                type="file"
              />
            </div>
            <div>
              <p className="text-foreground text-sm font-medium">
                {fullName || user?.name || "Unnamed User"}
              </p>
              <p className="text-muted-foreground text-xs">
                Upload a new avatar or remove the current one.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  disabled={isUploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  size="sm"
                  variant="outline"
                >
                  Upload
                </Button>
                <Button
                  disabled={
                    isUploadingAvatar || !(profile?.avatarUrl || user?.image)
                  }
                  onClick={removeAvatar}
                  size="sm"
                  variant="ghost"
                >
                  Remove
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="border-border/30 border-b px-5 py-4">
            <h3 className="text-foreground text-sm font-semibold">
              Personal Information
            </h3>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Update your personal details.
            </p>
          </div>
          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <div className="relative">
                  <User className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    className="pl-9"
                    id="firstName"
                    onChange={(event) => setFirstName(event.target.value)}
                    value={firstName}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  onChange={(event) => setLastName(event.target.value)}
                  value={lastName}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  id="email"
                  readOnly
                  type="email"
                  value={user?.email ?? ""}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone number</Label>
              <div className="relative">
                <Phone className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  id="phone"
                  onChange={(event) => setPhone(event.target.value)}
                  type="tel"
                  value={phone}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <div className="relative">
                <MapPin className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  id="location"
                  onChange={(event) => setLocation(event.target.value)}
                  value={location}
                />
              </div>
            </div>
          </div>
          <div className="border-border/30 bg-surface-2/30 border-t px-5 py-4">
            <Button
              disabled={isSavingProfile || !isProfileReady}
              onClick={saveProfile}
              size="sm"
            >
              {isSavingProfile ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </Card>

        <Card>
          <div className="border-border/30 border-b px-5 py-4">
            <h3 className="text-foreground text-sm font-semibold">Password</h3>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {canChangePassword
                ? "Update your password to keep your account secure."
                : "Password is managed by your sign-in provider."}
            </p>
          </div>
          {canChangePassword ? (
            <>
              <div className="space-y-4 p-5">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current password</Label>
                  <PasswordInput
                    id="currentPassword"
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    value={currentPassword}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New password</Label>
                    <PasswordInput
                      id="newPassword"
                      onChange={(event) => setNewPassword(event.target.value)}
                      value={newPassword}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm password</Label>
                    <PasswordInput
                      id="confirmPassword"
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      value={confirmPassword}
                    />
                  </div>
                </div>
              </div>
              <div className="border-border/30 bg-surface-2/30 border-t px-5 py-4">
                <Button
                  disabled={isChangingPassword}
                  onClick={handlePasswordSubmit}
                  size="sm"
                >
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </Button>
              </div>
            </>
          ) : (
            <div className="text-muted-foreground p-5 text-sm">
              You signed in with Google or GitHub. Manage your password there.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
