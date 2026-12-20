"use client";

import {
  CameraIcon as Camera,
  CircleNotchIcon as Loader2,
  FloppyDiskIcon as Save,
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

export default function SettingsPage() {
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

  const handlePasswordSave = async () => {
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Settings</h2>
          <p className="text-sm text-gray-500">Manage your account.</p>
        </div>
        <Button
          className="gap-2"
          disabled={isSavingProfile || !isProfileReady}
          onClick={saveProfile}
        >
          {isSavingProfile ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {isSavingProfile ? "Saving…" : "Save changes"}
        </Button>
      </div>

      <Card className="p-6">
        <h3 className="mb-4 font-semibold text-gray-900">Profile</h3>
        <div className="flex items-start gap-6">
          <div className="relative">
            <Avatar className="size-20">
              <AvatarImage
                alt={fullName || user?.name || "Profile"}
                src={profile?.avatarUrl ?? user?.image ?? ""}
              />
              <AvatarFallback className="bg-gray-100 text-2xl font-bold text-gray-600">
                {getInitials(fullName || user?.name)}
              </AvatarFallback>
            </Avatar>
            <button
              className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm"
              disabled={isUploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              type="button"
            >
              <Camera className="size-4 text-gray-500" />
            </button>
            <input
              accept="image/*"
              className="hidden"
              onChange={handleAvatarFileChange}
              ref={fileInputRef}
              type="file"
            />
          </div>

          <div className="flex-1 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  onChange={(event) => setFirstName(event.target.value)}
                  value={firstName}
                />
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
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                onChange={(event) => setLocation(event.target.value)}
                value={location}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                onChange={(event) => setPhone(event.target.value)}
                type="tel"
                value={phone}
              />
            </div>
            <div className="flex gap-2">
              <Button
                disabled={isUploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                size="sm"
                type="button"
                variant="outline"
              >
                Upload image
              </Button>
              <Button
                disabled={
                  isUploadingAvatar || !(profile?.avatarUrl || user?.image)
                }
                onClick={removeAvatar}
                size="sm"
                type="button"
                variant="ghost"
              >
                Remove image
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="mb-4 font-semibold text-gray-900">Email</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" readOnly type="email" value={user?.email ?? ""} />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="mb-4 font-semibold text-gray-900">Password</h3>
        {canChangePassword ? (
          <div className="space-y-4">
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
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  value={confirmPassword}
                />
              </div>
            </div>
            <div>
              <Button
                disabled={isChangingPassword}
                onClick={handlePasswordSave}
              >
                {isChangingPassword ? "Updating…" : "Update password"}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            Your Google or GitHub account manages your password.
          </p>
        )}
      </Card>

      <Card className="border-red-200 p-6">
        <h3 className="mb-2 font-semibold text-red-600">Danger Zone</h3>
        <p className="mb-4 text-sm text-gray-500">
          Deleting your account can't be undone.
        </p>
        <Button variant="destructive">Delete account</Button>
      </Card>
    </div>
  );
}
