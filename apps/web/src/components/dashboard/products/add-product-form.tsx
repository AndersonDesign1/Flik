"use client";

import {
  ArrowLeftIcon as ArrowLeft,
  CurrencyDollarIcon as DollarSign,
  FileTextIcon as FileText,
  ImageIcon,
  CircleNotchIcon as Loader2,
  PlusIcon as Plus,
  UploadSimpleIcon as Upload,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("templates");
  const [tagsInput, setTagsInput] = useState("");
  const [priceInput, setPriceInput] = useState("29");
  const [comparePriceInput, setComparePriceInput] = useState("49");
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
      toast.error("Cover must be an image file");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error("Cover image must be 10MB or smaller");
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
        toast.error(`${file.name} must be 10MB or smaller`);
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
      setFiles((prev) => prev.filter((_, i) => i !== index));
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
      setGalleryImages((prev) => prev.filter((_, i) => i !== index));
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

    if (!trimmedName) {
      toast.error("Product name is required");
      return false;
    }

    if (trimmedSlug.length < 3) {
      toast.error("Product URL must be at least 3 characters");
      return false;
    }

    if (status === "active" && !trimmedDescription) {
      toast.error("Description is required to publish");
      return false;
    }

    const parsedPrice = Math.max(0, parsePriceValue(priceInput, 0));
    const parsedComparePriceRaw = parsePriceValue(comparePriceInput, 0);
    const parsedComparePrice =
      comparePriceInput.trim().length > 0
        ? Math.max(0, parsedComparePriceRaw)
        : undefined;

    if (
      parsedComparePrice !== undefined &&
      parsedComparePrice > 0 &&
      parsedComparePrice < parsedPrice
    ) {
      toast.error("Compare-at price must be greater than or equal to price");
      return false;
    }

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
        error instanceof Error
          ? error.message
          : "We couldn't publish your product. Check the required fields and try again."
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
        error instanceof Error
          ? error.message
          : "We couldn't save your draft. Try again."
      );
    } finally {
      setIsSavingDraft(false);
    }
  };

  const previewPrice = parsePriceValue(priceInput, 0);

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <input
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            uploadCover(file).catch(() => undefined);
          }
          event.target.value = "";
        }}
        ref={coverInputRef}
        type="file"
      />
      <input
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        multiple
        onChange={(event) => {
          const selectedImages = Array.from(event.target.files ?? []);
          if (selectedImages.length > 0) {
            uploadGalleryImages(selectedImages).catch(() => undefined);
          }
          event.target.value = "";
        }}
        ref={galleryInputRef}
        type="file"
      />
      <input
        className="hidden"
        multiple
        onChange={(event) => {
          const selectedFiles = Array.from(event.target.files ?? []);
          if (selectedFiles.length > 0) {
            uploadProductFiles(selectedFiles).catch(() => undefined);
          }
          event.target.value = "";
        }}
        ref={fileInputRef}
        type="file"
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            className="border-border bg-card text-muted-foreground hover:bg-muted flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors"
            href="/sell/products"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="text-title-1 text-foreground text-balance">
              Add New Product
            </h1>
            <p className="text-muted-foreground hidden text-sm sm:block">
              Create a new digital product to sell
            </p>
          </div>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <Button
            className="border-border flex-1 sm:flex-none"
            disabled={isSavingDraft || isSubmitting}
            onClick={() => {
              handleSaveDraft().catch(() => undefined);
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            {isSavingDraft ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Save draft"
            )}
          </Button>
          <Button
            className="flex-1 gap-2 sm:flex-none"
            disabled={isSubmitting || isSavingDraft}
            size="sm"
            type="submit"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span className="hidden sm:inline">Publishing...</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">Publish</span>
                <span className="hidden sm:inline">Publish product</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
                <FileText className="text-muted-foreground size-5" />
              </div>
              <div>
                <h2 className="text-foreground font-medium">
                  Product Information
                </h2>
                <p className="text-muted-foreground text-sm">
                  Basic details about your product
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product name</Label>
                <Input
                  className="h-11"
                  id="name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Ultimate Design System"
                  required
                  value={name}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Product URL</Label>
                <Input
                  className="h-11"
                  id="slug"
                  onChange={(event) => {
                    setIsSlugManuallyEdited(true);
                    setSlug(slugifyProductName(event.target.value));
                  }}
                  placeholder="ultimate-design-system"
                  value={slug}
                />
                <p className="text-muted-foreground text-xs">
                  Public link:{" "}
                  <span className="text-foreground font-medium">
                    /products/{slug || "your-product"}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  className="border-border bg-card placeholder:text-muted-foreground focus:border-ring min-h-[150px] w-full resize-none rounded-lg border px-4 py-3 text-sm focus:ring-0 focus:outline-none"
                  id="description"
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe your product in detail. What's included? Who is it for?"
                  required
                  value={description}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="product-category">Category</Label>
                  <Select onValueChange={setCategory} value={category}>
                    <SelectTrigger
                      className="h-11 w-full"
                      id="product-category"
                    >
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="templates">Templates</SelectItem>
                      <SelectItem value="courses">Courses</SelectItem>
                      <SelectItem value="ebooks">eBooks</SelectItem>
                      <SelectItem value="software">Software</SelectItem>
                      <SelectItem value="design">Design Assets</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    className="h-11"
                    id="tags"
                    onChange={(event) => setTagsInput(event.target.value)}
                    placeholder="design, templates, figma"
                    value={tagsInput}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
                <ImageIcon className="text-muted-foreground size-5" />
              </div>
              <div>
                <h2 className="text-foreground font-medium">Gallery images</h2>
                <p className="text-muted-foreground text-sm">
                  Add extra screenshots or product previews
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {galleryImages.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {galleryImages.map((image, index) => (
                    <div
                      className="group border-border bg-muted relative overflow-hidden rounded-xl border"
                      key={image.storageId}
                    >
                      {/* biome-ignore lint/performance/noImgElement: previews are local blob URLs, which next/image cannot load. */}
                      {/* biome-ignore lint/correctness/useImageSize: the 4:3 tile sets the size. */}
                      <img
                        alt={image.fileName}
                        className="aspect-[4/3] h-full w-full object-cover"
                        src={image.previewUrl}
                      />
                      <button
                        className="bg-card/95 hover:bg-card absolute top-3 right-3 flex size-8 items-center justify-center rounded-full shadow-sm transition"
                        onClick={() => {
                          removeGalleryImage(index).catch(() => undefined);
                        }}
                        type="button"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-border bg-surface-2 text-muted-foreground rounded-xl border border-dashed px-4 py-6 text-center text-sm">
                  Add supporting images to make the storefront page feel richer.
                </div>
              )}

              <button
                className="border-border text-muted-foreground hover:border-border-strong hover:bg-muted flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 transition-colors"
                onClick={() => galleryInputRef.current?.click()}
                type="button"
              >
                <AnimatedIcon className="size-4" icon={Plus} movement="turn" />
                <span className="text-sm">Add gallery images</span>
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
                <ImageIcon className="text-muted-foreground size-5" />
              </div>
              <div>
                <h2 className="text-foreground font-medium">Cover image</h2>
                <p className="text-muted-foreground text-sm">
                  This will be displayed on your product page
                </p>
              </div>
            </div>

            {coverPreviewUrl ? (
              <div className="border-border bg-muted relative aspect-video overflow-hidden rounded-xl border">
                {/* biome-ignore lint/performance/noImgElement: local object URL preview for in-form upload */}
                <img
                  alt="Product cover preview"
                  className="h-full w-full object-cover"
                  height={720}
                  src={coverPreviewUrl}
                  width={1280}
                />
                <button
                  className="bg-card absolute top-3 right-3 flex size-8 items-center justify-center rounded-full shadow-md"
                  onClick={() => {
                    removeCover().catch(() => undefined);
                  }}
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <button
                className="border-border bg-surface-2 hover:border-border-strong hover:bg-muted flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-colors"
                onClick={() => coverInputRef.current?.click()}
                type="button"
              >
                <div className="bg-card flex h-12 w-12 items-center justify-center rounded-full shadow-sm">
                  <Upload className="text-muted-foreground size-5" />
                </div>
                <div className="text-center">
                  <p className="text-foreground text-sm font-medium">
                    Click to upload cover image
                  </p>
                  <p className="text-muted-foreground text-xs">
                    PNG, JPG, WEBP up to 10MB (1280x720 recommended)
                  </p>
                </div>
              </button>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
                <AnimatedIcon
                  className="text-muted-foreground size-5"
                  icon={Upload}
                  movement="lift"
                />
              </div>
              <div>
                <h2 className="text-foreground font-medium">Product files</h2>
                <p className="text-muted-foreground text-sm">
                  Upload the files customers will download
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {files.map((file, index) => (
                <div
                  className="border-border bg-surface-2 flex items-center justify-between rounded-lg border p-4"
                  key={file.storageId}
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-card flex size-10 items-center justify-center rounded-lg">
                      <FileText className="text-muted-foreground size-5" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        {file.fileName}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {(file.fileSize / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      removeFile(index).catch(() => undefined);
                    }}
                    type="button"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}

              <button
                className="border-border text-muted-foreground hover:border-border-strong hover:bg-muted flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                type="button"
              >
                <AnimatedIcon className="size-4" icon={Plus} movement="turn" />
                <span className="text-sm">Add file</span>
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
                <DollarSign className="text-muted-foreground size-5" />
              </div>
              <div>
                <h2 className="text-foreground font-medium">Pricing</h2>
                <p className="text-muted-foreground text-sm">
                  Set your product price
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price (USD)</Label>
                <div className="relative">
                  <span className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2">
                    $
                  </span>
                  <Input
                    className="h-11 pl-8"
                    id="price"
                    min="0"
                    onChange={(event) => setPriceInput(event.target.value)}
                    placeholder="29"
                    required
                    step="0.01"
                    type="number"
                    value={priceInput}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="comparePrice">
                  Compare-at Price (optional)
                </Label>
                <div className="relative">
                  <span className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2">
                    $
                  </span>
                  <Input
                    className="h-11 pl-8"
                    id="comparePrice"
                    min="0"
                    onChange={(event) =>
                      setComparePriceInput(event.target.value)
                    }
                    placeholder="49"
                    step="0.01"
                    type="number"
                    value={comparePriceInput}
                  />
                </div>
                <p className="text-muted-foreground text-xs">
                  Shows as original price with discount
                </p>
              </div>

              <div className="border-border border-t pt-4">
                <label className="flex items-center gap-3">
                  <input
                    checked={allowCustomPrice}
                    className="border-border-strong size-4 rounded"
                    onChange={(event) =>
                      setAllowCustomPrice(event.target.checked)
                    }
                    type="checkbox"
                  />
                  <span className="text-foreground text-sm">
                    Allow customers to pay what they want
                  </span>
                </label>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-border bg-surface-2 border-b px-6 py-4">
              <h3 className="text-foreground text-sm font-medium">
                Product Preview
              </h3>
            </div>
            <div className="p-4">
              <div className="bg-muted aspect-video overflow-hidden rounded-lg">
                {coverPreviewUrl ? (
                  // biome-ignore lint/performance/noImgElement: local object URL preview for in-form upload
                  <img
                    alt="Product preview"
                    className="h-full w-full object-cover"
                    height={720}
                    src={coverPreviewUrl}
                    width={1280}
                  />
                ) : (
                  <div className="text-muted-foreground flex h-full items-center justify-center">
                    <ImageIcon className="size-8" />
                  </div>
                )}
              </div>
              <div className="mt-4">
                <p className="text-foreground font-medium">
                  {name.trim() || "Your Product Name"}
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                  }).format(previewPrice)}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
