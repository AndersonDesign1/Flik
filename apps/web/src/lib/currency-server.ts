import { cookies, headers } from "next/headers";
import type { Currency } from "../../convex/lib/fees";
import { isCurrency } from "../../convex/lib/fees";
import {
  COUNTRY_HEADER,
  CURRENCY_COOKIE,
  currencyForCountry,
} from "./currency";

/**
 * The visitor's currency, for pages that render on every request anyway. Static
 * pages read the cookie in the browser instead (`useCurrency`).
 */
export async function readCurrency(): Promise<Currency> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  const chosen = jar.get(CURRENCY_COOKIE)?.value;
  return isCurrency(chosen)
    ? chosen
    : currencyForCountry(head.get(COUNTRY_HEADER));
}
