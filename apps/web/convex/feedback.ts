import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { authComponent } from "./auth";

const FEEDBACK_TYPE = v.union(
  v.literal("bug"),
  v.literal("feature"),
  v.literal("improvement"),
  v.literal("other")
);

export const SUBJECT_MAX = 120;
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 4000;
/** How many notes one person can send in an hour, to keep spam out. */
export const HOURLY_LIMIT = 5;
const HOUR = 60 * 60 * 1000;

/** Saves a signed-in person's feedback so the team can read it. */
export const submitFeedback = mutation({
  args: {
    message: v.string(),
    subject: v.string(),
    type: FEEDBACK_TYPE,
  },
  returns: v.id("feedback"),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new ConvexError({
        code: "UNAUTHORIZED",
        message: "Sign in to send feedback.",
      });
    }

    const subject = args.subject.trim();
    const message = args.message.trim();
    if (!subject || subject.length > SUBJECT_MAX) {
      throw new ConvexError({
        code: "INVALID_FEEDBACK",
        message: `Add a subject of up to ${SUBJECT_MAX} characters.`,
      });
    }
    if (message.length < MESSAGE_MIN || message.length > MESSAGE_MAX) {
      throw new ConvexError({
        code: "INVALID_FEEDBACK",
        message: `Write between ${MESSAGE_MIN} and ${MESSAGE_MAX} characters.`,
      });
    }

    const now = Date.now();
    const recent = await ctx.db
      .query("feedback")
      .withIndex("by_user_id_created_at", (q) =>
        q.eq("userId", user._id).gt("createdAt", now - HOUR)
      )
      .take(HOURLY_LIMIT);
    if (recent.length >= HOURLY_LIMIT) {
      throw new ConvexError({
        code: "RATE_LIMITED",
        message: "You’ve sent a lot this hour. Try again later.",
      });
    }

    return await ctx.db.insert("feedback", {
      userId: user._id,
      type: args.type,
      subject,
      message,
      createdAt: now,
    });
  },
});
