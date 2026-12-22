"use client";

import { CircleNotchIcon as Loader2 } from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  previewUrl: string;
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

export function AddProductForm() {
  const router = useRouter();
  const generateProductUploadUrl = useMutation(
    api.products.generateProductUploadUrl
  );
  const deleteUploadedFile = useMutation(api.products.deleteUploadedFile);
  const registerUploadedFile = useMutation(api.products.registerUploadedFile);
  const createProduct = useMutation(api.products.createProduct);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const { hasPendingUploads, isUploading, trackUpload } = usePendingUploads();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("templates");
  const [tagsInput, setTagsInput] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [comparePriceInput, setComparePriceInput] = useState("");
  const [allowCustomPrice, setAllowCustomPrice] = useState(false);

  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverStorageId, setCoverStorageId] = useState<Id<"_storage"> | null>(
    null
  );
  const [galleryImages, setGalleryImages] = useState<UploadedProductImage[]>(
    []
  );
  const [files, setFiles] = useState<UploadedProductFile[]>([]);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedStorageIdsRef = useRef<Set<Id<"_storage">>>(new Set());
  const galleryImagesRef = useRef<UploadedProductImage[]>([]);
  const isSubmittedRef = useRef(false);

  useEffect(() => {
    galleryImagesRef.current = galleryImages;
  }, [galleryImages]);

  useEffect(() => {
    if (isSlugManuallyEdited) {
      return;
    }

    setSlug(slugifyProductName(name));
  }, [isSlugManuallyEdited, name]);

  useEffect(
    () => () => {
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      for (const image of galleryImagesRef.current) {
        URL.revokeObjectURL(image.previewUrl);
      }
    },
    [coverPreviewUrl]
  );

  useEffect(
    () => () => {
      if (isSubmittedRef.current) {
        return;
      }

      for (const storageId of uploadedStorageIdsRef.current) {
        deleteUploadedFile({ storageId }).catch(() => undefined);
      }
    },
    [deleteUploadedFile]
  );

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

  const parseTags = () =>
    tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

  const parsePriceValue = (raw: string, fallback = 0) => {
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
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

      if (coverStorageId) {
        await deleteUploadedFile({ storageId: coverStorageId });
        uploadedStorageIdsRef.current.delete(coverStorageId);
      }
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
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

    if (newFiles.length > availableSlots) {
      toast.error(
        `Only ${availableSlots} file${availableSlots === 1 ? "" : "s"} can be added`
      );
    }

    const filesToUpload = newFiles.slice(0, availableSlots);

    for (const file of filesToUpload) {
      if (file.size > MAX_PRODUCT_FILE_SIZE_BYTES) {
        toast.error(`${file.name} is larger than 250MB`);
        continue;
      }

      try {
        // biome-ignore lint/performance/noAwaitInLoops: files upload one at a time so they keep their order and a slow link is not flooded.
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
        // biome-ignore lint/performance/noAwaitInLoops: files upload one at a time so they keep their order and a slow link is not flooded.
        const uploadedStorageId = await uploadFileToConvex(file);
        const previewUrl = URL.createObjectURL(file);
        setGalleryImages((prev) => [
          ...prev,
          {
            storageId: uploadedStorageId,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || undefined,
            previewUrl,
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
      await deleteUploadedFile({ storageId: fileToRemove.storageId });
      uploadedStorageIdsRef.current.delete(fileToRemove.storageId);
      setFiles((prev) =>
        prev.filter((file) => file.storageId !== fileToRemove.storageId)
      );
      toast.success("File removed");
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
      await deleteUploadedFile({ storageId: imageToRemove.storageId });
      uploadedStorageIdsRef.current.delete(imageToRemove.storageId);
      URL.revokeObjectURL(imageToRemove.previewUrl);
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
      await deleteUploadedFile({ storageId: coverStorageId });
      uploadedStorageIdsRef.current.delete(coverStorageId);
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverStorageId(null);
      setCoverPreviewUrl(null);
      toast.success("Cover removed");
    } catch {
      toast.error("We couldn't remove the cover image. Try again.");
    }
  };

  const submitProduct = async (status: "active" | "draft") => {
    const trimmedName = name.trim();
    const trimmedSlug = slugifyProductName(slug);
    const trimmedDescription = description.trim();

    if (hasPendingUploads()) {
      toast.error("Your files are still uploading. Save when they’re done.");
      return false;
    }

    if (!trimmedName) {
      toast.error("Add a name first.");
      return false;
    }

    if (trimmedSlug.length < 3) {
      toast.error("The link needs at least 3 characters.");
      return false;
    }

    if (status === "active" && !trimmedDescription) {
      toast.error("Add a description before you publish.");
      return false;
    }

    const prices = checkPrices(priceInput, comparePriceInput);
    if (!prices.ok) {
      toast.error(prices.message);
      return false;
    }
    const parsedPrice = prices.price;
    const parsedComparePrice = prices.compareAtPrice;

    await createProduct({
      name: trimmedName,
      slug: trimmedSlug,
      description: trimmedDescription,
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

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const saved = await submitProduct("active");
      if (!saved) {
        return;
      }

      isSubmittedRef.current = true;
      uploadedStorageIdsRef.current.clear();
      toast.success("Product published");
      router.push("/sell/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "We couldn’t publish your product. Check the required fields and try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const saved = await submitProduct("draft");
      if (!saved) {
        return;
      }

      isSubmittedRef.current = true;
      uploadedStorageIdsRef.current.clear();
      toast.success("Draft saved");
      router.push("/sell/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getErrorMessage(error, "We couldn’t save your draft. Try again.")
      );
    } finally {
      setIsSavingDraft(false);
    }
  };

  const previewPrice = parsePriceValue(priceInput, 0);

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
            <Button
              aria-busy={isSavingDraft}
              disabled={isSavingDraft || isSubmitting || isUploading}
              onClick={() => {
                handleSaveDraft().catch(() => undefined);
              }}
              type="button"
              variant="outline"
            >
              {isSavingDraft ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : null}
              Save draft
            </Button>
            <Button
              aria-busy={isSubmitting}
              disabled={isSubmitting || isSavingDraft || isUploading}
              type="submit"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : null}
              {isUploading ? "Uploading files…" : "Publish"}
            </Button>
          </>
        }
        description="Add what you’re selling, then publish it to your store."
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
                placeholder="Ultimate design system…"
                required
                value={name}
              />
            </Field>
            <Field
              hint={
                <>
                  Its page will be flikapp.xyz/products/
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
                  setIsSlugManuallyEdited(true);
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
                placeholder="What’s included and who it’s for…"
                required
                rows={6}
                value={description}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field htmlFor="product-category" label="Category">
                <CategorySelect
                  id="product-category"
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
                  placeholder="figma, templates…"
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
                src: image.previewUrl,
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
            price={previewPrice}
          />
        </div>
      </div>
    </form>
  );
}
