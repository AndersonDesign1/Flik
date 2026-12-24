import {
  GOODS,
  goodImage,
  STORE_ADDRESS,
  usd,
} from "@/components/landing/goods";
import type { StoreLook } from "@/components/landing/store-themes";
import type { StoreLayoutProduct } from "@/components/storefront/store-layout";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { STORE_FONT_INFO, STORE_LAYOUT_INFO } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import styles from "./store.module.css";

/** The sample store's products, for any page that shows it. */
export const SAMPLE_PRODUCTS: StoreLayoutProduct[] = (
  ["can", "box", "cass", "font", "book"] as const
).map((id) => {
  const { alt, kind, name, price } = GOODS[id];
  return {
    id,
    image: { alt, src: goodImage(id) },
    kind,
    name,
    price: usd(price, true),
  };
});

export const SAMPLE_LINE = "Kits, type and presets for small studios.";
export const SAMPLE_ACTION = "Buy all five, $99";

/**
 * The whole stage in one look: the wall, the heading on it and the store, all
 * from Flik's real store themes and layouts. The heading and the window stand
 * in the same place in each, so they line up when one is pulled over another.
 */
export function StoreFront({
  look,
  main,
  owner,
  slug,
}: {
  look: StoreLook;
  /** The one that screen readers get. The others only repeat it. */
  main: boolean;
  owner: string;
  slug: string;
}) {
  const settings = [
    ["Layout", STORE_LAYOUT_INFO[look.layout].label],
    ["Colours", look.name],
    ["Type", STORE_FONT_INFO[look.fonts].label],
  ];
  return (
    <StoreThemeProvider
      className={
        "bg-store-button text-store-button-foreground font-store-body size-full"
      }
      scope={`home-${look.name}`}
      theme={look}
    >
      <div
        aria-hidden={main ? undefined : true}
        className={styles.inside}
        data-fonts={look.fonts}
      >
        <div className={styles.words}>
          <h2 className={cn(styles.title, "font-store-display text-balance")}>
            <span className="lg:block">Your store </span>
            <span className="lg:block">looks like you, </span>
            <span className="lg:block">not like us</span>
          </h2>
          <p className="text-body lg:text-body-lg mt-3 lg:mt-5 lg:max-w-80">
            Same five products, four layouts. Move everything around, then pick
            the colours and type.
          </p>
          <dl className={styles.settings}>
            {settings.map(([name, value]) => (
              <div key={name}>
                <dt className="text-body-sm">{name}</dt>
                <dd className="font-store-display">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          className={cn(styles.window, "bg-store-bg text-store-fg shadow-2xl")}
        >
          <p className="border-store-border text-code flex h-10 items-center justify-center border-b px-4 font-mono">
            <span className="truncate">
              {STORE_ADDRESS}
              {slug}
            </span>
          </p>
          <div className={styles.page}>
            <StoreLayout
              action={SAMPLE_ACTION}
              layout={look.layout}
              line={SAMPLE_LINE}
              name={`${owner}’s shelf`}
              products={SAMPLE_PRODUCTS}
            />
          </div>
        </div>
      </div>
    </StoreThemeProvider>
  );
}
