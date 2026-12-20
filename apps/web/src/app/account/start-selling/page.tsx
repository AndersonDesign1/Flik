"use client";

import {
  ArrowRightIcon as ArrowRight,
  SealCheckIcon as BadgeCheck,
  StorefrontIcon as Store,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "../../../../convex/_generated/api";

const primaryCtaClassName =
  "bg-primary text-primary-foreground shadow-sm hover:bg-primary-violet-800 disabled:bg-muted disabled:text-muted-foreground";

function slugifyStoreName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gu, "")
    .replace(/\s+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
}

export default function StartSellingPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const workspaceAccess = useQuery(api.platform.getWorkspaceAccess);
  const myStore = useQuery(api.stores.getMyStore);
  const createStore = useMutation(api.stores.createStore);

  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [description, setDescription] = useState("");

  const derivedSlug = storeSlug || slugifyStoreName(storeName);
  const canSubmit = storeName.trim().length >= 2;
  const hasSellerWorkspace = !!workspaceAccess?.canAccessSeller;
  const hasStore = !!myStore;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit) {
      toast.error("Enter a store name to continue");
      return;
    }

    setIsSubmitting(true);
    try {
      await createStore({
        description: description.trim() || undefined,
        name: storeName,
        slug: storeSlug.trim() || undefined,
      });
      toast.success("Your store is ready");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't create your store. Try a different name or try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (workspaceAccess === undefined || myStore === undefined) {
    return <div className="bg-muted/40 h-40 animate-pulse rounded-xl" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-foreground text-2xl font-semibold">
          Open your store
        </h2>
        <p className="text-muted-foreground max-w-2xl text-sm">
          Use one account for buying and selling. Create your store once, then
          switch between shopping and your dashboard whenever you need.
        </p>
      </div>

      {hasStore ? null : (
        <Card className="border-primary-violet/20 bg-primary-violet-50/40 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-foreground text-base font-semibold">
                Selling is on for your account, but your store isn't created
                yet.
              </p>
              <p className="text-muted-foreground text-sm">
                Add a store name below, then create your store to go to your
                dashboard.
              </p>
            </div>
            <Button
              className={primaryCtaClassName}
              disabled={isSubmitting || !canSubmit}
              form="create-store-form"
              type="submit"
            >
              {isSubmitting ? "Creating store…" : "Create store"}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6">
          {hasStore ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-600">
                  <BadgeCheck className="size-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-foreground text-lg font-semibold">
                    Your store is live
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {myStore.name} is already connected to this account.
                  </p>
                </div>
              </div>
              <div className="border-border/50 bg-muted/30 rounded-xl border p-4">
                <p className="text-foreground text-sm font-medium">Store URL</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  /store/{myStore.slug}
                </p>
              </div>
              <Button
                className={primaryCtaClassName}
                onClick={() => {
                  router.push("/dashboard");
                  router.refresh();
                }}
              >
                Go to your dashboard
                <ArrowRight className="size-4" />
              </Button>
            </div>
          ) : (
            <form
              className="flex flex-col gap-5"
              id="create-store-form"
              onSubmit={handleSubmit}
            >
              <div className="space-y-2">
                <label
                  className="text-foreground text-sm font-medium"
                  htmlFor="store-name"
                >
                  Store name
                </label>
                <Input
                  id="store-name"
                  onChange={(event) => setStoreName(event.target.value)}
                  placeholder="Studio North"
                  value={storeName}
                />
              </div>

              <div className="space-y-2">
                <label
                  className="text-foreground text-sm font-medium"
                  htmlFor="store-slug"
                >
                  Store URL
                </label>
                <Input
                  id="store-slug"
                  onChange={(event) => setStoreSlug(event.target.value)}
                  placeholder="studio-north"
                  value={storeSlug}
                />
                <p className="text-muted-foreground text-xs">
                  Your public store will appear at{" "}
                  <span className="text-foreground font-medium">
                    /store/{derivedSlug || "your-store"}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <label
                  className="text-foreground text-sm font-medium"
                  htmlFor="store-description"
                >
                  Short description
                </label>
                <Textarea
                  id="store-description"
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Tell customers what you sell and why your store is worth following."
                  rows={4}
                  value={description}
                />
              </div>

              <Button
                className={primaryCtaClassName}
                disabled={isSubmitting || !canSubmit}
                type="submit"
              >
                {isSubmitting ? "Creating store…" : "Create store"}
                <ArrowRight className="size-4" />
              </Button>
              {canSubmit ? null : (
                <p className="text-muted-foreground text-xs">
                  Enter at least 2 characters for the store name to enable the
                  button.
                </p>
              )}
            </form>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary-violet/10 text-primary-violet rounded-xl p-2">
              <Store className="size-5" />
            </div>
            <div>
              <h3 className="text-foreground text-lg font-semibold">
                One account, two sides
              </h3>
              <p className="text-muted-foreground text-sm">
                Shopping stays available after you start selling.
              </p>
            </div>
          </div>

          <div className="border-border/50 bg-muted/30 space-y-3 rounded-xl border p-4">
            <div>
              <p className="text-foreground text-sm font-medium">Shopping</p>
              <p className="text-muted-foreground text-xs">
                Purchases, library, wishlist, profile and discovery.
              </p>
            </div>
            <div>
              <p className="text-foreground text-sm font-medium">
                Your dashboard
              </p>
              <p className="text-muted-foreground text-xs">
                Products, analytics, payouts, customers and store settings.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <Link
              className="text-primary-violet font-medium hover:underline"
              href="/account"
            >
              Back to your account
            </Link>
            {hasStore && hasSellerWorkspace ? (
              <Link
                className="text-primary-violet font-medium hover:underline"
                href="/dashboard"
              >
                Go to your dashboard
              </Link>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
