/**
 * Who may use a stored file. Convex file ids say nothing about their owner, so
 * `product_uploads` keeps one row per product file for as long as it exists,
 * and files with no row can only be claimed right after they're uploaded.
 */
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./functions";

/** An upload is registered seconds after it finishes; a day is generous. */
const CLAIM_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Refuses a file that is already used, or was uploaded long ago. */
export async function assertUnclaimedUpload(
  ctx: MutationCtx,
  storageId: Id<"_storage">
) {
  const [file, claim] = await Promise.all([
    ctx.db.system.get(storageId),
    ctx.db
      .query("product_uploads")
      .withIndex("by_storage_id", (q) => q.eq("storageId", storageId))
      .first(),
  ]);
  if (!file || claim || Date.now() - file._creationTime > CLAIM_WINDOW_MS) {
    throw new ConvexError({
      code: "FILE_IN_USE",
      message: "That file can't be used. Upload it again.",
    });
  }
}

/** The person's own upload that no product uses yet, or null. */
export async function findPendingUpload(
  ctx: MutationCtx,
  userId: string,
  storageId: Id<"_storage">
) {
  const upload = await ctx.db
    .query("product_uploads")
    .withIndex("by_user_id_storage_id", (q) =>
      q.eq("userId", userId).eq("storageId", storageId)
    )
    .first();
  return upload && upload.attachedAt === undefined ? upload : null;
}

/** Deletes a product's file along with the record of who uploaded it. */
export async function deleteProductFile(
  ctx: MutationCtx,
  storageId: Id<"_storage">
) {
  const uploads = await ctx.db
    .query("product_uploads")
    .withIndex("by_storage_id", (q) => q.eq("storageId", storageId))
    .collect();
  await Promise.all(uploads.map((upload) => ctx.db.delete(upload._id)));
  await ctx.storage.delete(storageId);
}

/**
 * What a buyer can download: the product's files today, then any the seller
 * has taken off since the buyer ordered.
 */
export async function filesForBuyer(
  ctx: QueryCtx,
  product: Doc<"products">,
  purchase: Doc<"purchases">
): Promise<Doc<"products">["files"]> {
  if (!product.previousFiles?.length) {
    return product.files;
  }
  const order = await ctx.db.get(purchase.orderId);
  const orderedAt = order?.createdAt ?? purchase.createdAt;
  return [
    ...product.files,
    ...product.previousFiles.filter((file) => file.removedAt >= orderedAt),
  ];
}
