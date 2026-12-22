"use client";

import {
  CircleNotchIcon as Loader2,
  PackageIcon as Package,
  TrashIcon as Trash2,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AddFilesButton,
  CategorySelect,
  CoverPicker,
  Field,
  FileList,
  FormSection,
  GalleryGrid,
  MoneyInput,
  ProductFormBar,
  ProductPreview,
} from "@/components/dashboard/products/product-form-parts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { usePendingUploads } from "@/hooks/use-pending-uploads";
import { getErrorMessage } from "@/lib/error-message";
import { checkPrices } from "@/lib/product-price";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_PRODUCT_FILE_SIZE_BYTES = 250 * 1024 * 1024;
const MAX_PRODUCT_FILES = 20;
const MAX_GALLERY_IMAGES = 8;

interface UploadedProductFile {
  fileName: string;
  fileSize: number;
  mimeType?: string;
  storageId: Id<"_storage">;
}

interface UploadedProductImage extends UploadedProductFile {
  url?: string;
}

interface EditProductFormProps {
  productSlugOrId: string;
}

function slugifyProductName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gu, "")
    .replace(/\s+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
}

function normalizeCategoryValue(input: string) {
  const normalized = input.trim().toLowerCase();
  const allowedCategories = new Set([
    "templates",
    "courses",
    "ebooks",
    "software",
    "design",
    "other",
  ]);

  return allowedCategories.has(normalized) ? normalized : "other";
}

export function EditProductForm({ productSlugOrId }: EditProductFormProps) {
  const router = useRouter();
  const product = useQuery(api.products.getMyProductForEdit, {
    slugOrId: productSlugOrId,
  });

  const generateProductUploadUrl = useMutation(
    api.products.generateProductUploadUrl
  );
  const deleteUploadedFile = useMutation(api.products.deleteUploadedFile);
  const registerUploadedFile = useMutation(api.products.registerUploadedFile);
  const updateProduct = useMutation(api.products.updateProduct);
  const deleteProduct = useMutation(api.products.deleteProduct);

  const [isInitialized, setIsInitialized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { hasPendingUploads, isUploading, trackUpload } = usePendingUploads();
  // The version this form was filled from, sent back with the save.
  const [openedAt, setOpenedAt] = useState<number | undefined>();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("templates");
  const [tagsInput, setTagsInput] = useState("");
  const [priceInput, setPriceInput] = useState("0");
  const [comparePriceInput, setComparePriceInput] = useState("");
  const [allowCustomPrice, setAllowCustomPrice] = useState(false);
  const [status, setStatus] = useState<"draft" | "active">("draft");

  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverStorageId, setCoverStorageId] = useState<Id<"_storage"> | null>(
    null
  );
  const [galleryImages, setGalleryImages] = useState<UploadedProductImage[]>(
    []
  );
  const [files, setFiles] = useState<UploadedProductFile[]>([]);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedStorageIdsRef = useRef<Set<Id<"_storage">>>(new Set());

  useEffect(() => {
    if (!product || isInitialized) {
      return;
    }

    setName(product.name);
    setSlug(product.slug);
    setDescription(product.description);
    setCategory(normalizeCategoryValue(product.category));
    setTagsInput(product.tags.join(", "));
    setPriceInput(product.price.toString());
    setComparePriceInput(product.compareAtPrice?.toString() ?? "");
    setAllowCustomPrice(product.allowCustomPrice);
    setStatus(product.status);
    setCoverStorageId(product.coverStorageId ?? null);
    setCoverPreviewUrl(product.coverUrl ?? null);
    setGalleryImages(product.galleryImages);
    setFiles(product.files);
    setOpenedAt(product.updatedAt);
    setIsInitialized(true);
  }, [isInitialized, product]);

  useEffect(
    () => () => {
      for (const storageId of uploadedStorageIdsRef.current) {
        deleteUploadedFile({ storageId }).catch(() => undefined);
      }
    },
    [deleteUploadedFile]
  );

  const parseTags = () =>
    tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

  const parsePriceValue = (raw: string, fallback = 0) => {
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const uploadFileToConvex = async (file: File): Promise<Id<"_storage">> => {
    const uploadUrl = await generateProductUploadUrl();
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    });

    if (!uploadResponse.ok) {
      throw new Error(
        "We couldn't upload that file. Check the file and try again."
      );
    }

    const { storageId } = (await uploadResponse.json()) as {
      storageId?: Id<"_storage">;
    };

    if (!storageId) {
      throw new Error("Upload did not return a storageId");
    }

    try {
      await registerUploadedFile({
        storageId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || undefined,
      });
      uploadedStorageIdsRef.current.add(storageId);
    } catch (error) {
      await deleteUploadedFile({ storageId }).catch(() => undefined);
      throw new Error("We couldn't attach that file. Try uploading it again.", {
        cause: error,
      });
    }

    return storageId;
  };

  const uploadCover = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("The cover needs to be an image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error("The cover needs to be 10 MB or smaller.");
      return;
    }

    try {
      const uploadedStorageId = await uploadFileToConvex(file);
      const previewUrl = URL.createObjectURL(file);

      if (coverStorageId && uploadedStorageIdsRef.current.has(coverStorageId)) {
        await deleteUploadedFile({ storageId: coverStorageId });
        uploadedStorageIdsRef.current.delete(coverStorageId);
      }

      setCoverStorageId(uploadedStorageId);
      setCoverPreviewUrl(previewUrl);
      toast.success("Cover image uploaded");
    } catch {
      toast.error("We couldn't upload the cover image. Try again.");
    }
  };

  const uploadProductFiles = async (newFiles: File[]) => {
    const availableSlots = Math.max(0, MAX_PRODUCT_FILES - files.length);

    if (availableSlots <= 0) {
      toast.error(`Maximum ${MAX_PRODUCT_FILES} files allowed per product`);
      return;
    }

    const filesToUpload = newFiles.slice(0, availableSlots);

    for (const file of filesToUpload) {
      if (file.size > MAX_PRODUCT_FILE_SIZE_BYTES) {
        toast.error(`${file.name} is larger than 250MB`);
        continue;
      }

      try {
        // biome-ignore lint/performance/noAwaitInLoops: uploads run one at a time so large files don't compete for bandwidth
        const uploadedStorageId = await uploadFileToConvex(file);
        setFiles((prev) => [
          ...prev,
          {
            storageId: uploadedStorageId,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || undefined,
          },
        ]);
      } catch {
        toast.error(`Failed to upload ${file.name}`);
      }
    }
  };

  const uploadGalleryImages = async (newFiles: File[]) => {
    const availableSlots = Math.max(
      0,
      MAX_GALLERY_IMAGES - galleryImages.length
    );

    if (availableSlots <= 0) {
      toast.error(`Maximum ${MAX_GALLERY_IMAGES} gallery images allowed`);
      return;
    }

    const imagesToUpload = newFiles.slice(0, availableSlots);

    for (const file of imagesToUpload) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image file`);
        continue;
      }

      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        toast.error(`${file.name} needs to be 10 MB or smaller.`);
        continue;
      }

      try {
        // biome-ignore lint/performance/noAwaitInLoops: uploads run one at a time so large files don't compete for bandwidth
        const uploadedStorageId = await uploadFileToConvex(file);
        const previewUrl = URL.createObjectURL(file);
        setGalleryImages((prev) => [
          ...prev,
          {
            storageId: uploadedStorageId,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || undefined,
            url: previewUrl,
          },
        ]);
      } catch {
        toast.error(`Failed to upload ${file.name}`);
      }
    }
  };

  const removeFile = async (index: number) => {
    const fileToRemove = files[index];
    if (!fileToRemove) {
      return;
    }

    try {
      if (uploadedStorageIdsRef.current.has(fileToRemove.storageId)) {
        await deleteUploadedFile({ storageId: fileToRemove.storageId });
        uploadedStorageIdsRef.current.delete(fileToRemove.storageId);
      }
      setFiles((prev) =>
        prev.filter((file) => file.storageId !== fileToRemove.storageId)
      );
    } catch {
      toast.error("We couldn't remove that file. Try again.");
    }
  };

  const removeGalleryImage = async (index: number) => {
    const imageToRemove = galleryImages[index];
    if (!imageToRemove) {
      return;
    }

    try {
      if (uploadedStorageIdsRef.current.has(imageToRemove.storageId)) {
        await deleteUploadedFile({ storageId: imageToRemove.storageId });
        uploadedStorageIdsRef.current.delete(imageToRemove.storageId);
      }
      if (imageToRemove.url?.startsWith("blob:")) {
        URL.revokeObjectURL(imageToRemove.url);
      }
      setGalleryImages((prev) =>
        prev.filter((image) => image.storageId !== imageToRemove.storageId)
      );
      toast.success("Gallery image removed");
    } catch {
      toast.error("We couldn't remove that image. Try again.");
    }
  };

  const removeCover = async () => {
    if (!coverStorageId) {
      setCoverPreviewUrl(null);
      return;
    }

    try {
      if (uploadedStorageIdsRef.current.has(coverStorageId)) {
        await deleteUploadedFile({ storageId: coverStorageId });
        uploadedStorageIdsRef.current.delete(coverStorageId);
      }
      setCoverStorageId(null);
      setCoverPreviewUrl(null);
    } catch {
      toast.error("We couldn't remove the cover image. Try again.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!product) {
      toast.error("We couldn’t find this product.");
      setIsSubmitting(false);
      return;
    }

    if (hasPendingUploads()) {
      toast.error("Your files are still uploading. Save when they’re done.");
      setIsSubmitting(false);
      return;
    }

    const prices = checkPrices(priceInput, comparePriceInput);
    if (!prices.ok) {
      toast.error(prices.message);
      setIsSubmitting(false);
      return;
    }
    const parsedPrice = prices.price;
    const parsedComparePrice = prices.compareAtPrice;
    const trimmedSlug = slugifyProductName(slug);

    if (trimmedSlug.length < 3) {
      toast.error("The link needs at least 3 characters.");
      setIsSubmitting(false);
      return;
    }

    try {
      await updateProduct({
        productId: product._id,
        expectedUpdatedAt: openedAt,
        name: name.trim(),
        slug: trimmedSlug,
        description: description.trim(),
        category: normalizeCategoryValue(category),
        tags: parseTags(),
        price: parsedPrice,
        compareAtPrice: parsedComparePrice,
        allowCustomPrice,
        status,
        coverStorageId: coverStorageId ?? undefined,
        galleryImages: galleryImages.map((image) => ({
          storageId: image.storageId,
          fileName: image.fileName,
          fileSize: image.fileSize,
          mimeType: image.mimeType,
        })),
        files,
      });
      uploadedStorageIdsRef.current.clear();
      toast.success("Product updated");
      router.push("/sell/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getErrorMessage(error, "We couldn’t save your changes. Try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    if (!product) {
      toast.error("We couldn’t find this product.");
      setIsDeleting(false);
      return;
    }

    try {
      const result = await deleteProduct({ productId: product._id });
      toast.success(
        result === "archived"
          ? "Product archived. Buyers keep their downloads."
          : "Product deleted"
      );
      router.push("/sell/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getErrorMessage(error, "We couldn’t delete this product. Try again.")
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (product === undefined) {
    return (
      <div aria-busy className="grid gap-6 lg:grid-cols-3">
        <span className="sr-only" role="status">
          Loading your product…
        </span>
        <Skeleton className="h-112 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (product === null) {
    return (
      <EmptyState
        action={
          <Button asChild variant="outline">
            <Link href="/sell/products">Back to products</Link>
          </Button>
        }
        description="It may have been deleted, or the link is wrong."
        icon={Package}
        title="We couldn’t find that product"
      />
    );
  }

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
      <input
        accept="image/png,image/jpeg,image/webp"
        aria-label="Choose a cover image"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            trackUpload(uploadCover(file)).catch(() => undefined);
          }
          event.target.value = "";
        }}
        ref={coverInputRef}
        tabIndex={-1}
        type="file"
      />
      <input
        accept="image/png,image/jpeg,image/webp"
        aria-label="Choose gallery images"
        className="sr-only"
        multiple
        onChange={(event) => {
          const selectedImages = Array.from(event.target.files ?? []);
          if (selectedImages.length > 0) {
            trackUpload(uploadGalleryImages(selectedImages)).catch(
              () => undefined
            );
          }
          event.target.value = "";
        }}
        ref={galleryInputRef}
        tabIndex={-1}
        type="file"
      />
      <input
        aria-label="Choose product files"
        className="sr-only"
        multiple
        onChange={(event) => {
          const selectedFiles = Array.from(event.target.files ?? []);
          if (selectedFiles.length > 0) {
            trackUpload(uploadProductFiles(selectedFiles)).catch(
              () => undefined
            );
          }
          event.target.value = "";
        }}
        ref={fileInputRef}
        tabIndex={-1}
        type="file"
      />

      <ProductFormBar
        actions={
          <>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  aria-busy={isDeleting}
                  disabled={isDeleting}
                  type="button"
                  variant="ghost"
                >
                  {isDeleting ? (
                    <Loader2 aria-hidden className="size-4 animate-spin" />
                  ) : (
                    <Trash2 aria-hidden className="size-4" />
                  )}
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                  <AlertDialogDescription>
                    If nobody has bought it, the product and its files are
                    deleted for good. If it has sales, it’s archived instead, so
                    buyers keep their downloads.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction
                    className={buttonVariants({ variant: "destructive" })}
                    onClick={handleDelete}
                  >
                    Delete product
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              aria-busy={isSubmitting}
              disabled={isSubmitting || isUploading}
              type="submit"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : null}
              {isUploading ? "Uploading files…" : "Save changes"}
            </Button>
          </>
        }
        description={
          status === "active"
            ? "This product is on your store. Changes show once you save."
            : "This product is a draft, so only you can see it."
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <FormSection title="Details">
            <Field htmlFor="name" label="Name">
              <Input
                autoComplete="off"
                id="name"
                name="name"
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>
            <Field
              hint={
                <>
                  Its page is flikapp.xyz/products/
                  {slug || "your-product"}
                </>
              }
              htmlFor="slug"
              label="Link"
            >
              <Input
                aria-describedby="slug-hint"
                autoComplete="off"
                id="slug"
                name="slug"
                onChange={(event) => {
                  setSlug(slugifyProductName(event.target.value));
                }}
                spellCheck={false}
                value={slug}
              />
            </Field>
            <Field htmlFor="description" label="Description">
              <Textarea
                id="description"
                name="description"
                onChange={(event) => setDescription(event.target.value)}
                required={status === "active"}
                rows={6}
                value={description}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field htmlFor="category" label="Category">
                <CategorySelect
                  id="category"
                  onChange={setCategory}
                  value={category}
                />
              </Field>
              <Field
                hint="Separate them with commas."
                htmlFor="tags"
                label="Tags"
              >
                <Input
                  aria-describedby="tags-hint"
                  autoComplete="off"
                  id="tags"
                  name="tags"
                  onChange={(event) => setTagsInput(event.target.value)}
                  value={tagsInput}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            description="Buyers download these after paying."
            title="Files"
          >
            <FileList
              files={files.map((file) => ({
                fileName: file.fileName,
                fileSize: file.fileSize,
                key: file.storageId,
              }))}
              onRemove={(index) => {
                removeFile(index).catch(() => undefined);
              }}
            />
            <div>
              <AddFilesButton
                label="Add files"
                onClick={() => fileInputRef.current?.click()}
              />
            </div>
          </FormSection>

          <FormSection
            description="Shown at the top of your product page and in your store."
            title="Cover image"
          >
            <CoverPicker
              onPick={() => coverInputRef.current?.click()}
              onRemove={() => {
                removeCover().catch(() => undefined);
              }}
              previewUrl={coverPreviewUrl}
            />
          </FormSection>

          <FormSection title="Gallery">
            <GalleryGrid
              images={galleryImages.map((image) => ({
                key: image.storageId,
                name: image.fileName,
                src: image.url,
              }))}
              onRemove={(index) => {
                removeGalleryImage(index).catch(() => undefined);
              }}
            />
            <div>
              <AddFilesButton
                label="Add images"
                onClick={() => galleryInputRef.current?.click()}
              />
            </div>
          </FormSection>
        </div>

        <div className="flex flex-col gap-6">
          <FormSection
            description="Drafts stay hidden from your store."
            title="Status"
          >
            <SegmentedControl
              label="Status"
              onChange={setStatus}
              options={[
                { label: "Published", value: "active" },
                { label: "Draft", value: "draft" },
              ]}
              value={status}
            />
          </FormSection>
          <FormSection title="Price">
            <Field htmlFor="price" label="Price">
              <MoneyInput
                id="price"
                onChange={setPriceInput}
                placeholder="0.00"
                required
                value={priceInput}
              />
            </Field>
            <Field
              hint="Shown crossed out beside the price. Leave it empty for no sale price."
              htmlFor="comparePrice"
              label="Was (optional)"
            >
              <MoneyInput
                describedBy="comparePrice-hint"
                id="comparePrice"
                onChange={setComparePriceInput}
                value={comparePriceInput}
              />
            </Field>
            <div className="flex items-start gap-3">
              <Checkbox
                aria-describedby="allow-custom-price-hint"
                checked={allowCustomPrice}
                id="allow-custom-price"
                onCheckedChange={(checked) =>
                  setAllowCustomPrice(checked === true)
                }
              />
              <div className="flex flex-col gap-1">
                <Label htmlFor="allow-custom-price">
                  Let buyers choose what they pay
                </Label>
                <p
                  className="text-caption text-muted-foreground text-pretty"
                  id="allow-custom-price-hint"
                >
                  Your product page says so. Checkout charges the price above
                  for now.
                </p>
              </div>
            </div>
          </FormSection>
          <ProductPreview
            coverUrl={coverPreviewUrl}
            name={name}
            price={parsePriceValue(priceInput, 0)}
          />
        </div>
      </div>
    </form>
  );
}
