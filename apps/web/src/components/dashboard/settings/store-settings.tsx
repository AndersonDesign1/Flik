"use client";

import { ArrowSquareOutIcon as ExternalLink } from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "../../../../convex/_generated/api";

const DESCRIPTION_MAX = 280;

type Store = NonNullable<
  ReturnType<typeof useQuery<typeof api.stores.getMyStore>>
>;

function ProfileForm({ store }: { store: Store }) {
  const updateMyStore = useMutation(api.stores.updateMyStore);
  const [name, setName] = useState(store.name);
  const [description, setDescription] = useState(store.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed =
    name.trim() !== store.name ||
    description.trim() !== (store.description ?? "");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateMyStore({ name, description });
      toast.success("Store details saved");
    } catch (caught) {
      const data = caught instanceof ConvexError ? caught.data : null;
      setError(
        (data as { message?: string } | null)?.message ??
          "We couldn’t save your store. Try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <form className="flex flex-col gap-5" onSubmit={save}>
        <div className="flex flex-col gap-1">
          <h2 className="text-title-3">Store profile</h2>
          <p className="text-body-sm text-muted-foreground text-pretty">
            Buyers see these on your store page.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="store-name">Store name</Label>
          <Input
            id="store-name"
            maxLength={100}
            minLength={2}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="store-description">Description</Label>
          <Textarea
            aria-describedby="store-description-count"
            id="store-description"
            maxLength={DESCRIPTION_MAX}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            value={description}
          />
          <p
            className="text-caption text-muted-foreground tabular-nums"
            id="store-description-count"
          >
            {description.length} of {DESCRIPTION_MAX}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-body-sm font-medium">Store link</span>
          <div className="flex flex-wrap items-center gap-3">
            <code className="text-code bg-muted rounded-md px-2 py-1">
              flikapp.xyz/store/{store.slug}
            </code>
            <Link
              className="text-body-sm text-link inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
              href={`/store/${store.slug}`}
              target="_blank"
            >
              View store
              <ExternalLink aria-hidden className="size-4" />
            </Link>
          </div>
        </div>

        {error ? (
          <p
            className="bg-danger-subtle text-danger rounded-lg px-3 py-2 text-sm"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div>
          <Button
            aria-busy={saving}
            disabled={!changed || saving}
            type="submit"
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function LinkCard({
  href,
  label,
  text,
  title,
}: {
  href: string;
  label: string;
  text: string;
  title: string;
}) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-3">{title}</h2>
        <p className="text-body-sm text-muted-foreground text-pretty">{text}</p>
      </div>
      <Button asChild variant="outline">
        <Link href={href}>{label}</Link>
      </Button>
    </Card>
  );
}

/** The seller's store settings, saved to their real store. */
export function StoreSettings() {
  const store = useQuery(api.stores.getMyStore);

  if (store === undefined) {
    return (
      <div aria-busy className="flex max-w-2xl flex-col gap-6">
        <span className="sr-only" role="status">
          Loading your store…
        </span>
        <Skeleton className="h-96" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {store ? (
        // Keyed so the form starts over if the saved store changes.
        <ProfileForm key={store.updatedAt} store={store} />
      ) : (
        <LinkCard
          href="/account/start-selling"
          label="Start selling"
          text="Settings need a store to change."
          title="Open a store first"
        />
      )}
      <LinkCard
        href="/dashboard/payouts"
        label="Open payouts"
        text="Your bank and payouts are set up through Bachs."
        title="Bank and payouts"
      />
      <LinkCard
        href="/dashboard/profile"
        label="Open profile"
        text="Your name, email and password live on your profile."
        title="Your account"
      />
    </div>
  );
}
