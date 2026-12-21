import { describe, expect, test } from "bun:test";
import { timeAgo } from "./time-ago";

const now = new Date(2026, 11, 21, 12, 0).getTime();

describe("timeAgo", () => {
  test("reads like a person would say it", () => {
    expect(timeAgo(now - 10_000, now)).toBe("Just now");
    expect(timeAgo(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(timeAgo(now - 3 * 3_600_000, now)).toBe("3 h ago");
    expect(timeAgo(now - 30 * 3_600_000, now)).toBe("Yesterday");
    expect(timeAgo(now - 3 * 86_400_000, now)).toBe("3 days ago");
  });

  test("older items show their date", () => {
    expect(timeAgo(new Date(2026, 10, 2).getTime(), now)).toBe("Nov 2");
    expect(timeAgo(new Date(2025, 10, 2).getTime(), now)).toBe("Nov 2, 2025");
  });

  test("a clock a little ahead still says just now", () => {
    expect(timeAgo(now + 5000, now)).toBe("Just now");
  });
});
