import { KIND_PAINT } from "@/components/storefront/product-box";
import { productKind } from "@/lib/product-kind";

const COATS = [
  "var(--shelf)",
  "var(--tint-foreground)",
  "var(--tint-sun)",
  "var(--tint-pink)",
  "var(--logo-white)",
  "var(--tint-peach)",
];

const shade = (percent: number) =>
  `color-mix(in srgb, var(--tint-foreground) ${percent}%, transparent)`;

/** The same visitor always wears the same coat. */
function coatFor(id: string) {
  let sum = 0;
  for (const letter of id) {
    sum = (sum * 31 + (letter.codePointAt(0) ?? 0)) % 997;
  }
  return COATS[sum % COATS.length];
}

/**
 * One visitor, as a wooden figure on the shop floor. With something in their
 * bag they carry its box, in the colour of that kind of product.
 */
export function Pawn({
  carries,
  coat: chosen,
  id,
}: {
  /** The category of what's in their bag. */
  carries?: string | null;
  /** A colour to wear instead of their own. */
  coat?: string;
  id: string;
}) {
  const coat = chosen ?? coatFor(id);
  return (
    <svg aria-hidden className="block w-full" viewBox="0 0 48 76">
      <ellipse cx="25" cy="73" fill={shade(22)} rx="21" ry="3" />
      <path
        d="M24 24c9 0 11 7 12 16l5 27a5 5 0 0 1-5 6H12a5 5 0 0 1-5-6l5-27c1-9 3-16 12-16Z"
        fill={coat}
      />
      <path
        d="M27 24c7 1 8 8 9 16l5 27a5 5 0 0 1-5 6h-8c4-14 4-34-1-49Z"
        fill={shade(20)}
      />
      <circle cx="24" cy="15" fill={coat} r="13" />
      <path d="M27 2.4a13 13 0 0 1 0 25.2c7-6 7-19 0-25.2Z" fill={shade(20)} />
      <ellipse
        cx="19"
        cy="10"
        fill="color-mix(in srgb, var(--logo-white) 35%, transparent)"
        rx="3.5"
        ry="2.5"
        transform="rotate(-35 19 10)"
      />
      {carries ? (
        <g>
          <path d="M14 40h20v20H14z" fill={KIND_PAINT[productKind(carries)]} />
          <path d="m34 40 5-2v20l-5 2z" fill={shade(45)} />
          <path
            d="M17 44h11M17 48h7"
            stroke="var(--tint-foreground)"
            strokeLinecap="round"
            strokeWidth="2.4"
          />
        </g>
      ) : null}
    </svg>
  );
}
