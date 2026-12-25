import { startOfLastDays } from "@/lib/seller-stats";

const LONG_AGO = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
});

export interface Day<T> {
  items: T[];
  key: string;
  label: string;
}

/** Items in the order they came, under "Today", "Yesterday" or their date. */
export function byDay<T extends { at: number }>(
  items: T[],
  now: number
): Day<T>[] {
  const today = startOfLastDays(now, 1);
  const yesterday = startOfLastDays(now, 2);
  const days: Day<T>[] = [];
  for (const item of items) {
    const key = new Date(item.at).toDateString();
    const last = days.at(-1);
    if (last?.key === key) {
      last.items.push(item);
      continue;
    }
    let label = LONG_AGO.format(item.at);
    if (item.at >= today) {
      label = "Today";
    } else if (item.at >= yesterday) {
      label = "Yesterday";
    }
    days.push({ items: [item], key, label });
  }
  return days;
}
