const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "Just now", "5 min ago", "3 h ago", "2 days ago", then a date. */
export function timeAgo(at: number, now: number) {
  const elapsed = Math.max(0, now - at);
  if (elapsed < MINUTE) {
    return "Just now";
  }
  if (elapsed < HOUR) {
    return `${Math.floor(elapsed / MINUTE)} min ago`;
  }
  if (elapsed < DAY) {
    return `${Math.floor(elapsed / HOUR)} h ago`;
  }
  const days = Math.floor(elapsed / DAY);
  if (days < 7) {
    return days === 1 ? "Yesterday" : `${days} days ago`;
  }
  return new Date(at).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year:
      new Date(at).getFullYear() === new Date(now).getFullYear()
        ? undefined
        : "numeric",
  });
}
