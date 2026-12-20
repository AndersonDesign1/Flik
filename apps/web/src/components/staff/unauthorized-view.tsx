"use client";

import { LockKeyIcon as LockKeyhole } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface UnauthorizedViewProps {
  isAuthenticated: boolean;
}

export function UnauthorizedView({ isAuthenticated }: UnauthorizedViewProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="bg-muted flex size-16 items-center justify-center rounded-full">
        <LockKeyhole className="text-muted-foreground size-8" />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-foreground text-2xl font-semibold">
          {isAuthenticated ? "Access Denied" : "Login Required"}
        </h1>
        <p className="text-muted-foreground max-w-sm text-sm">
          {isAuthenticated
            ? "You don't have permission to access the staff panel. Please contact an administrator."
            : "Please sign in to access the staff panel."}
        </p>
      </div>
      <div className="flex gap-3">
        {isAuthenticated ? (
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        ) : (
          <>
            <Button asChild variant="outline">
              <Link href="/">Go Home</Link>
            </Button>
            <Button
              asChild
              className="bg-primary hover:bg-primary-hover text-primary-foreground"
            >
              <Link href="/login">Sign In</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
