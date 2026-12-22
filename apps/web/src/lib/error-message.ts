import { ConvexError } from "convex/values";

/** The message a Convex function meant for people, or the fallback. */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: unknown } | string | null;
    if (typeof data === "string") {
      return data;
    }
    return typeof data?.message === "string" ? data.message : fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
