import Image from "next/image";
import type { GoodId } from "@/components/landing/goods";
import {
  GOODS,
  goodImage,
  STORE_ADDRESS,
  usd,
} from "@/components/landing/goods";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import type { StoreTheme } from "@/lib/store-theme/theme";

const ON_SHOW: GoodId[] = ["box", "font", "can"];

/**
 * A sample store in the real theme system. Every line has a fixed height, so
 * changing the type never moves the page. Only colours cross over.
 */
export function StoreWindow({
  owner,
  slug,
  theme,
}: {
  owner: string;
  slug: string;
  theme: Partial<StoreTheme>;
}) {
  return (
    <StoreThemeProvider
      className="bg-store-bg text-store-fg font-store-body ring-store-border overflow-hidden rounded-2xl shadow-2xl ring-1 [&,&_*]:transition-colors [&,&_*]:duration-200 motion-reduce:[&,&_*]:duration-150"
      scope="home-sample"
      theme={theme}
    >
      <p className="border-store-border text-code flex h-9 items-center justify-center border-b px-4 font-mono lg:h-11">
        <span className="truncate">
          {STORE_ADDRESS}
          {slug}
        </span>
      </p>
      <div className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-6 lg:gap-7 lg:p-10">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
          <div className="w-full min-w-0">
            <h3 className="font-store-display text-title-1 md:text-display-md xl:text-display-lg truncate leading-tight md:leading-tight xl:leading-tight">
              {owner}’s shelf
            </h3>
            <p className="text-body-sm sm:text-body max-sm:text-caption mt-1 line-clamp-2 h-10 sm:h-12">
              Kits, type and presets for small studios.
            </p>
          </div>
          {/* A picture of the button, not one to press. */}
          <p className="bg-store-button text-store-button-foreground rounded-store text-label flex h-11 shrink-0 items-center px-5 font-semibold whitespace-nowrap tabular-nums">
            Buy all three, $49
          </p>
        </div>
        <ul className="grid grid-cols-3 gap-2 sm:gap-4">
          {ON_SHOW.map((id) => (
            <li className="min-w-0" key={id}>
              <div className="bg-store-accent-soft rounded-store-card overflow-hidden">
                <Image
                  alt={GOODS[id].alt}
                  className="w-full"
                  height={640}
                  sizes="(min-width: 1024px) 240px, 30vw"
                  src={goodImage(id)}
                  width={640}
                />
              </div>
              <p className="text-label flex h-9 items-center justify-between gap-2 font-semibold">
                <span className="truncate max-sm:sr-only">
                  {GOODS[id].name}
                </span>
                <span className="tabular-nums">
                  {usd(GOODS[id].price, true)}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </StoreThemeProvider>
  );
}
