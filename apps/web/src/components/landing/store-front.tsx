import Image from "next/image";
import type { GoodId } from "@/components/landing/goods";
import {
  GOODS,
  goodImage,
  STORE_ADDRESS,
  usd,
} from "@/components/landing/goods";
import type { StoreLook } from "@/components/landing/store-themes";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { STORE_CORNER_RADII, STORE_FONT_INFO } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import styles from "./store.module.css";

const SMALL: GoodId[] = ["font", "can", "cass", "book"];

function Product({ big, id }: { big?: boolean; id: GoodId }) {
  const { alt, name, price } = GOODS[id];
  return (
    <li className={cn(styles.product, big && styles.big)}>
      <div className="bg-store-accent-soft rounded-store-card overflow-hidden">
        <Image
          alt={alt}
          draggable={false}
          height={900}
          sizes={
            big
              ? "(min-width: 1024px) 460px, 50vw"
              : "(min-width: 1024px) 240px, 40vw"
          }
          src={goodImage(id)}
          width={900}
        />
      </div>
      <p className="text-body-sm lg:text-body flex items-center justify-between gap-2 font-semibold">
        <span className="truncate">{name}</span>
        <span className="tabular-nums">{usd(price, true)}</span>
      </p>
    </li>
  );
}

/**
 * The whole stage in one look: the wall, the heading on it and the store, all
 * from Flik's real store themes. Every line has a fixed height, so the looks
 * line up when one is pulled over another.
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
    ["Theme", look.name],
    ["Type", STORE_FONT_INFO[look.fonts].label],
    ["Corners", STORE_CORNER_RADII[look.corners].label],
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
            One sample store, four looks. You pick the theme, type and corners
            on every plan.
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
            <div className={styles.top}>
              <div className="min-w-0">
                <h3 className={cn(styles.owner, "font-store-display")}>
                  {owner}’s shelf
                </h3>
                <p className="text-body-sm lg:text-body text-store-muted truncate">
                  Kits, type and presets for small studios.
                </p>
              </div>
              {/* A picture of the button, not one to press. */}
              <p className="bg-store-button text-store-button-foreground rounded-store text-body-sm lg:text-body flex h-11 shrink-0 items-center px-5 font-semibold whitespace-nowrap tabular-nums lg:h-12 lg:px-7">
                Buy all five, $99
              </p>
            </div>
            <ul className={styles.products}>
              <Product big id="box" />
              {SMALL.map((id) => (
                <Product id={id} key={id} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </StoreThemeProvider>
  );
}
