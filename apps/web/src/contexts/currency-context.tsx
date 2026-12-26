"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useSyncExternalStore } from "react";
import { CURRENCY_COOKIE } from "@/lib/currency";
import type { Currency } from "../../convex/lib/fees";
import { isCurrency } from "../../convex/lib/fees";

const A_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/** What the server used, so the first paint already has the right prices. */
const ServerCurrency = createContext<Currency>("USD");

export function CurrencyProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: Currency;
}) {
  return <ServerCurrency value={value}>{children}</ServerCurrency>;
}

/** The choice made on this visit, in case the browser keeps no cookies. */
let picked: Currency | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readCookie() {
  const value = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${CURRENCY_COOKIE}=`))
    ?.slice(CURRENCY_COOKIE.length + 1);
  return isCurrency(value) ? value : undefined;
}

function pick(currency: Currency) {
  picked = currency;
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API isn't in every browser we support.
  document.cookie = `${CURRENCY_COOKIE}=${currency}; path=/; max-age=${A_YEAR_IN_SECONDS}; samesite=lax`;
  for (const listener of listeners) {
    listener();
  }
}

/** The currency the visitor sees prices in, and a way to change it. */
export function useCurrency() {
  const fromServer = useContext(ServerCurrency);
  const currency = useSyncExternalStore(
    subscribe,
    () => picked ?? readCookie() ?? fromServer,
    () => fromServer
  );
  return [currency, pick] as const;
}
