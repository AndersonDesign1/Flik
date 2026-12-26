"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  ArrowLeftIcon as ArrowLeft,
  CurrencyDollarIcon as CurrencyDollar,
  FileTextIcon as FileText,
  ImageIcon,
  PlusIcon as Plus,
  UploadSimpleIcon as Upload,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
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
import { useIsDemo } from "@/hooks/use-is-demo";
import { formatMoney } from "@/lib/seller-stats";

/** The categories a product can sit in, in the order the picker lists them. */
export const PRODUCT_CATEGORIES = [
  { label: "Templates", value: "templates" },
  { label: "Courses", value: "courses" },
  { label: "eBooks", value: "ebooks" },
  { label: "Software", value: "software" },
  { label: "Design assets", value: "design" },
  { label: "Other", value: "other" },
] as const;

/** A row above the form: back to products, a line on the page and its buttons. */
export function ProductFormBar({
  actions,
  description,
}: {
  actions: ReactNode;
  description: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Button asChild size="icon" variant="outline">
          <Link aria-label="Back to products" href="/sell/products">
            <ArrowLeft aria-hidden className="size-4" />
          </Link>
        </Button>
        <p className="text-body-sm text-muted-foreground text-pretty">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

/** One card of the form, with a plain heading and a line under it. */
export function FormSection({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description?: string;
  title: string;
}) {
  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-3">{title}</h2>
        {description ? (
          <p className="text-body-sm text-muted-foreground text-pretty">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </Card>
  );
}

/** A labelled field with an optional hint under it. */
export function Field({
  children,
  hint,
  htmlFor,
  label,
}: {
  children: ReactNode;
  hint?: ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? (
        <p
          className="text-caption text-muted-foreground text-pretty"
          id={`${htmlFor}-hint`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The category picker, in sentence case. */
export function CategorySelect({
  id,
  onChange,
  value,
}: {
  id: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger className="w-full" id={id} size="lg">
        <SelectValue placeholder="Pick a category" />
      </SelectTrigger>
      <SelectContent>
        {PRODUCT_CATEGORIES.map((category) => (
          <SelectItem key={category.value} value={category.value}>
            {category.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A money amount with its sign inside the field, dollars unless told so. */
export function MoneyInput({
  describedBy,
  disabled,
  icon = CurrencyDollar,
  id,
  onChange,
  placeholder,
  required,
  value,
}: {
  describedBy?: string;
  disabled?: boolean;
  icon?: PhosphorIcon;
  id: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  value: string;
}) {
  return (
    <Input
      aria-describedby={describedBy}
      disabled={disabled}
      icon={icon}
      id={id}
      inputMode="decimal"
      min="0"
      name={id}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      required={required}
      step="0.01"
      type="number"
      value={value}
    />
  );
}

/** A button that opens a file picker. */
export function AddFilesButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  const isDemo = useIsDemo();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        disabled={isDemo}
        onClick={onClick}
        type="button"
        variant="outline"
      >
        <AnimatedIcon className="size-4" icon={Plus} movement="turn" />
        {label}
      </Button>
      {isDemo ? <DemoUploadNote /> : null}
    </div>
  );
}

/** Says why upload controls are switched off in the demo. */
function DemoUploadNote() {
  return (
    <p className="text-caption text-muted-foreground text-pretty">
      Uploading is off in the demo.
    </p>
  );
}

/** The product's cover: a preview with a remove button, or a drop target. */
export function CoverPicker({
  onPick,
  onRemove,
  previewUrl,
}: {
  onPick: () => void;
  onRemove: () => void;
  previewUrl: string | null;
}) {
  const isDemo = useIsDemo();
  if (previewUrl) {
    return (
      <div className="border-border bg-muted relative aspect-video overflow-hidden rounded-lg border">
        <Image
          alt="Cover preview"
          className="object-cover"
          fill
          sizes="(min-width: 1024px) 60vw, 100vw"
          src={previewUrl}
          // Previews can be local blob URLs, which only load unoptimized.
          unoptimized
        />
        <div className="absolute end-3 top-3">
          <Button
            aria-label="Remove cover image"
            onClick={onRemove}
            size="icon"
            type="button"
            variant="outline"
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
    );
  }
  if (isDemo) {
    return (
      <div className="border-border-strong bg-surface-2 flex aspect-video w-full items-center justify-center rounded-lg border border-dashed">
        <DemoUploadNote />
      </div>
    );
  }
  return (
    <button
      className="border-border-strong bg-surface-2 hover:bg-muted focus-visible:ring-ring flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
      onClick={onPick}
      type="button"
    >
      <AnimatedIcon
        className="text-muted-foreground size-6"
        icon={Upload}
        movement="lift"
      />
      <span className="flex flex-col gap-1 text-center">
        <span className="text-body-sm font-medium">Upload a cover image</span>
        <span className="text-caption text-muted-foreground">
          PNG, JPG or WEBP up to 10 MB. 1280 × 720 looks best.
        </span>
      </span>
    </button>
  );
}

export interface GalleryItem {
  key: string;
  name: string;
  src?: string;
}

/** Extra images in a grid, each with a remove button. */
export function GalleryGrid({
  images,
  onRemove,
}: {
  images: GalleryItem[];
  onRemove: (index: number) => void;
}) {
  if (images.length === 0) {
    return (
      <p className="text-body-sm text-muted-foreground text-pretty">
        Screenshots and previews make your product page easier to judge.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {images.map((image, index) => (
        <li
          className="border-border bg-muted relative aspect-[4/3] overflow-hidden rounded-lg border"
          key={image.key}
        >
          {image.src ? (
            <Image
              alt={image.name}
              className="object-cover"
              fill
              sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
              src={image.src}
              // Previews can be local blob URLs, which only load unoptimized.
              unoptimized
            />
          ) : (
            <span className="text-muted-foreground flex size-full items-center justify-center">
              <ImageIcon aria-hidden className="size-8" />
            </span>
          )}
          <div className="absolute end-2 top-2">
            <Button
              aria-label={`Remove ${image.name}`}
              onClick={() => onRemove(index)}
              size="icon"
              type="button"
              variant="outline"
            >
              <X aria-hidden className="size-4" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The files buyers download, each with its size and a remove button. */
export function FileList({
  files,
  onRemove,
}: {
  files: { fileName: string; fileSize: number; key: string }[];
  onRemove: (index: number) => void;
}) {
  if (files.length === 0) {
    return (
      <p className="text-body-sm text-muted-foreground text-pretty">
        Buyers download these after paying. Add at least one before you publish.
      </p>
    );
  }
  return (
    <ul className="divide-border border-border divide-y rounded-lg border">
      {files.map((file, index) => (
        <li className="flex items-center gap-3 px-4 py-3" key={file.key}>
          <FileText aria-hidden className="text-muted-foreground size-5" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-body-sm truncate font-medium">
              {file.fileName}
            </span>
            <span className="text-caption text-muted-foreground tabular-nums">
              {formatSize(file.fileSize)}
            </span>
          </span>
          <Button
            aria-label={`Remove ${file.fileName}`}
            onClick={() => onRemove(index)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden className="size-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** How the product will look in a store, as the seller types. */
export function ProductPreview({
  coverUrl,
  name,
  price,
}: {
  coverUrl: string | null;
  name: string;
  price: number;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-title-3">Preview</h2>
      <div className="bg-muted relative aspect-video overflow-hidden rounded-lg">
        {coverUrl ? (
          <Image
            alt=""
            className="object-cover"
            fill
            sizes="(min-width: 1024px) 30vw, 100vw"
            src={coverUrl}
            // Previews can be local blob URLs, which only load unoptimized.
            unoptimized
          />
        ) : (
          <span className="text-muted-foreground flex size-full items-center justify-center">
            <ImageIcon aria-hidden className="size-8" />
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-body-sm font-medium text-pretty">
          {name.trim() || "Your product’s name"}
        </p>
        <p className="text-body-sm text-muted-foreground tabular-nums">
          {formatMoney(Math.round(price * 100))}
        </p>
      </div>
    </Card>
  );
}
