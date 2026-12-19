"use client";

import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";

/** Rows per page in the dashboard's long tables. */
export const PAGE_SIZE = 25;

/** URL keys for one table: its search box, page and open detail panel. */
export interface TableUrlKeys {
  open: string;
  page: string;
  search: string;
}

/**
 * A table's search, page and open row, kept in the URL so a reload or a
 * shared link shows the same view. Closing the open row also clears
 * `clearOnClose`, the keys of anything shown inside its panel.
 */
export function useTableUrlState(
  keys: TableUrlKeys,
  clearOnClose: string[] = []
) {
  const [state, setState] = useQueryStates(
    {
      ...Object.fromEntries(clearOnClose.map((key) => [key, parseAsString])),
      [keys.search]: parseAsString.withDefault(""),
      [keys.page]: parseAsInteger.withDefault(1),
      [keys.open]: parseAsString,
    },
    { history: "replace" }
  );
  const search = (state[keys.search] as string | undefined) ?? "";
  const page = Math.max(1, (state[keys.page] as number | undefined) ?? 1);
  const openId = (state[keys.open] as string | null | undefined) ?? null;

  return {
    search,
    page,
    openId,
    setSearch: (value: string) =>
      setState({ [keys.search]: value, [keys.page]: null }),
    setPage: (value: number) =>
      setState({ [keys.page]: value > 1 ? value : null }),
    setOpenId: (value: string | null) =>
      setState({
        [keys.open]: value,
        ...(value === null
          ? Object.fromEntries(clearOnClose.map((key) => [key, null]))
          : {}),
      }),
  };
}

/** The rows on `page`, clamped to the last page. */
export function pageOf<T>(rows: T[], page: number) {
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PAGE_SIZE;
  return {
    rows: rows.slice(start, start + PAGE_SIZE),
    page: current,
    pageCount,
    start,
  };
}
