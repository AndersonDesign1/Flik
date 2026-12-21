"use client";

import {
  ArrowSquareOutIcon as ExternalLink,
  CircleNotchIcon as Loader,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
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

interface Draft {
  description: string;
  name: string;
}

type FieldErrors = Partial<Record<keyof Draft, string>>;

/** Mirrors updateStoreSchema, so most mistakes show before a request. */
function validate(draft: Draft): FieldErrors {
  const errors: FieldErrors = {};
  const name = draft.name.trim();
  if (name.length < 2) {
    errors.name = "Store name must be at least 2 characters.";
  } else if (name.length > 100) {
    errors.name = "Store name must be 100 characters or less.";
  }
  if (draft.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Description must be ${DESCRIPTION_MAX} characters or less.`;
  }
  return errors;
}

/** Asks before a dirty form is left by a reload, a close or a link. */
function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest("a");
      if (
        !link ||
        link.target === "_blank" ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        link.origin !== window.location.origin ||
        link.pathname === window.location.pathname
      ) {
        return;
      }
      // biome-ignore lint/suspicious/noAlert: a native prompt is the one that can stop a page change.
      if (!window.confirm("Leave without saving your store changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

function ProfileForm({ store }: { store: Store }) {
  const updateMyStore = useMutation(api.stores.updateMyStore);
  const router = useRouter();
  const saved: Draft = {
    name: store.name,
    description: store.description ?? "",
  };
  // Only edited fields live here, so a store update that arrives mid-edit
  // (a bank being approved) refreshes the rest without wiping the draft.
  const [draft, setDraft] = useState<Partial<Draft>>({});
  const values: Draft = { ...saved, ...draft };
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const changed =
    values.name.trim() !== saved.name ||
    values.description.trim() !== saved.description;
  useLeaveWarning(changed && !saving);

  const edit = (field: keyof Draft) => (value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const focusFirst = (found: FieldErrors) => {
    if (found.name) {
      nameRef.current?.focus();
    } else if (found.description) {
      descriptionRef.current?.focus();
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const found = validate(values);
    setErrors(found);
    if (found.name || found.description) {
      focusFirst(found);
      return;
    }
    setSaving(true);
    try {
      await updateMyStore({
        name: values.name,
        description: values.description,
      });
      setDraft({});
      toast.success("Store details saved");
      // The top bar's breadcrumb comes from the server layout.
      router.refresh();
    } catch (caught) {
      const data = caught instanceof ConvexError ? caught.data : null;
      const message =
        (data as { message?: string } | null)?.message ??
        "We couldn’t save your store. Try again.";
      // The server names the field in its message, as the schema does.
      if (message.startsWith("Store name")) {
        setErrors({ name: message });
        nameRef.current?.focus();
      } else if (message.startsWith("Description")) {
        setErrors({ description: message });
        descriptionRef.current?.focus();
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <form className="flex flex-col gap-5" noValidate onSubmit={save}>
        <div className="flex flex-col gap-1">
          <h2 className="text-title-3">Store profile</h2>
          <p className="text-body-sm text-muted-foreground text-pretty">
            Buyers see these on your store page.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="store-name">Store name</Label>
          <Input
            aria-describedby={errors.name ? "store-name-error" : undefined}
            aria-invalid={errors.name ? true : undefined}
            autoComplete="organization"
            id="store-name"
            name="storeName"
            onChange={(event) => edit("name")(event.target.value)}
            ref={nameRef}
            value={values.name}
          />
          <p
            aria-live="polite"
            className="text-body-sm text-danger empty:hidden"
            id="store-name-error"
          >
            {errors.name}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="store-description">Description</Label>
          <Textarea
            aria-describedby={
              errors.description
                ? "store-description-error store-description-count"
                : "store-description-count"
            }
            aria-invalid={errors.description ? true : undefined}
            autoComplete="off"
            id="store-description"
            name="description"
            onChange={(event) => edit("description")(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            ref={descriptionRef}
            rows={3}
            value={values.description}
          />
          <p
            aria-live="polite"
            className="text-body-sm text-danger empty:hidden"
            id="store-description-error"
          >
            {errors.description}
          </p>
          <p
            className="text-caption text-muted-foreground tabular-nums"
            id="store-description-count"
          >
            {values.description.length} of {DESCRIPTION_MAX}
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
              rel="noopener noreferrer"
              target="_blank"
            >
              View store
              <ExternalLink aria-hidden className="size-4" />
            </Link>
          </div>
        </div>

        {formError ? (
          <p
            className="bg-danger-subtle text-danger rounded-lg px-3 py-2 text-sm"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <div>
          <Button aria-busy={saving} disabled={saving} type="submit">
            {saving ? (
              <Loader aria-hidden className="size-4 animate-spin" />
            ) : null}
            Save changes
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
        <ProfileForm key={store._id} store={store} />
      ) : (
        <LinkCard
          href="/sell/start"
          label="Start selling"
          text="Settings need a store to change."
          title="Open a store first"
        />
      )}
      <LinkCard
        href="/sell/payouts"
        label="Open payouts"
        text="Your bank and payouts are set up through Bachs."
        title="Bank and payouts"
      />
      <LinkCard
        href="/settings"
        label="Open profile"
        text="Your name, email and password live on your profile."
        title="Your account"
      />
    </div>
  );
}
