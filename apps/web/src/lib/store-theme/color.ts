// Colour maths for store themes and the design page: hex parsing, WCAG
// contrast, and OKLCH lightness moves that keep a colour's hue.

export interface Rgb {
  b: number;
  g: number;
  r: number;
}

export interface Oklch {
  c: number;
  h: number;
  l: number;
}

// biome-ignore lint/style/useNamedCaptureGroup: the tsconfig target has no named groups in regex literals
const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/iu;
// Groups: red, green, blue, optional alpha.
const RGB_RE =
  // biome-ignore lint/style/useNamedCaptureGroup: the tsconfig target has no named groups in regex literals
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/iu;
const SRGB_RE =
  // biome-ignore lint/style/useNamedCaptureGroup: the tsconfig target has no named groups in regex literals
  /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/iu;

/** Parses `#rgb` or `#rrggbb` (the `#` is optional). Returns null otherwise. */
export function parseHex(input: string): Rgb | null {
  const match = HEX_RE.exec(input.trim());
  const hex = match?.[1];
  if (!hex) {
    return null;
  }
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function alphaOf(raw: string | undefined): number {
  if (!raw) {
    return 1;
  }
  return raw.endsWith("%")
    ? Number.parseFloat(raw) / 100
    : Number.parseFloat(raw);
}

export interface RgbAlpha {
  alpha: number;
  rgb: Rgb;
}

/**
 * Parses what `getComputedStyle` returns for a colour: hex, `rgb()`,
 * `rgba()` or `color(srgb …)`, keeping its alpha.
 */
export function parseCssColorAlpha(input: string): RgbAlpha | null {
  const value = input.trim();
  const hex = parseHex(value);
  if (hex) {
    return { rgb: hex, alpha: 1 };
  }
  const rgb = RGB_RE.exec(value);
  if (rgb) {
    return {
      rgb: { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) },
      alpha: alphaOf(rgb[4]),
    };
  }
  const srgb = SRGB_RE.exec(value);
  if (srgb) {
    return {
      rgb: {
        r: Number(srgb[1]) * 255,
        g: Number(srgb[2]) * 255,
        b: Number(srgb[3]) * 255,
      },
      alpha: alphaOf(srgb[4]),
    };
  }
  return null;
}

/**
 * Like `parseCssColorAlpha`, but only for opaque colours: a colour with
 * transparency returns null, because its contrast depends on what sits
 * behind it.
 */
export function parseCssColor(input: string): Rgb | null {
  const parsed = parseCssColorAlpha(input);
  return parsed && parsed.alpha >= 1 ? parsed.rgb : null;
}

/** Paints a translucent colour over an opaque one. */
export function composite(top: RgbAlpha, under: Rgb): Rgb {
  const a = Math.min(1, Math.max(0, top.alpha));
  return {
    r: top.rgb.r * a + under.r * (1 - a),
    g: top.rgb.g * a + under.g * (1 - a),
    b: top.rgb.b * a + under.b * (1 - a),
  };
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

export function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b]
    .map((channel) => clampByte(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Lower-case `#rrggbb`, or null when the input isn't a hex colour. */
export function normalizeHex(input: string): string | null {
  const rgb = parseHex(input);
  return rgb ? toHex(rgb) : null;
}

function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function fromLinear(value: number): number {
  const c =
    value <= 0.003_130_8 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return c * 255;
}

/** WCAG 2 relative luminance, 0 for black to 1 for white. */
export function luminance(color: Rgb): number {
  return (
    0.2126 * toLinear(color.r) +
    0.7152 * toLinear(color.g) +
    0.0722 * toLinear(color.b)
  );
}

/** WCAG 2 contrast ratio between two opaque colours, from 1 to 21. */
export function contrastRatio(a: Rgb | string, b: Rgb | string): number {
  const first = typeof a === "string" ? parseHex(a) : a;
  const second = typeof b === "string" ? parseHex(b) : b;
  if (!(first && second)) {
    return 1;
  }
  const la = luminance(first);
  const lb = luminance(second);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Rounds a ratio down to two places, so 4.497 never reads as 4.5. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}

export function toOklch(color: Rgb): Oklch {
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  const l = Math.cbrt(
    0.412_221_470_8 * r + 0.536_332_536_3 * g + 0.051_445_992_9 * b
  );
  const m = Math.cbrt(
    0.211_903_498_2 * r + 0.680_699_545_1 * g + 0.107_396_956_6 * b
  );
  const s = Math.cbrt(
    0.088_302_461_9 * r + 0.281_718_837_6 * g + 0.629_978_700_5 * b
  );
  const L = 0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s;
  const A = 1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s;
  const B = 0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s;
  const c = Math.hypot(A, B);
  const h = c < 1e-6 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: L, c, h };
}

function oklchToLinear({ l: L, c, h }: Oklch): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const A = c * Math.cos(rad);
  const B = c * Math.sin(rad);
  const l = (L + 0.396_337_777_4 * A + 0.215_803_757_3 * B) ** 3;
  const m = (L - 0.105_561_345_8 * A - 0.063_854_172_8 * B) ** 3;
  const s = (L - 0.089_484_177_5 * A - 1.291_485_548 * B) ** 3;
  return [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ];
}

const GAMUT_EPSILON = 1e-4;

function inGamut(channels: [number, number, number]): boolean {
  return channels.every(
    (channel) => channel >= -GAMUT_EPSILON && channel <= 1 + GAMUT_EPSILON
  );
}

/**
 * Converts OKLCH to sRGB. A colour outside sRGB keeps its lightness and hue
 * and loses chroma until it fits, so it never shifts towards another hue.
 */
export function fromOklch(color: Oklch): Rgb {
  const l = Math.min(1, Math.max(0, color.l));
  let channels = oklchToLinear({ ...color, l });
  if (!inGamut(channels)) {
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i += 1) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear({ l, c: mid, h: color.h }))) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    channels = oklchToLinear({ l, c: lo, h: color.h });
  }
  const [r, g, b] = channels.map((channel) =>
    fromLinear(Math.min(1, Math.max(0, channel)))
  );
  return { r: r ?? 0, g: g ?? 0, b: b ?? 0 };
}

/** Moves a colour's OKLCH lightness by `delta`, keeping its hue. */
export function shiftLightness(hex: string, delta: number): string {
  const rgb = parseHex(hex);
  if (!rgb) {
    return hex;
  }
  const lch = toOklch(rgb);
  return toHex(fromOklch({ ...lch, l: lch.l + delta }));
}

/** Mixes `a` into `b` in sRGB; `amount` 1 is all `a`. */
export function mixHex(a: string, b: string, amount: number): string {
  const first = parseHex(a);
  const second = parseHex(b);
  if (!(first && second)) {
    return a;
  }
  return toHex({
    r: first.r * amount + second.r * (1 - amount),
    g: first.g * amount + second.g * (1 - amount),
    b: first.b * amount + second.b * (1 - amount),
  });
}

/**
 * Returns the colour nearest to `hex` (by OKLCH lightness, hue kept) that
 * reaches `min` contrast against `against`, moving it darker or lighter.
 * Returns `hex` unchanged when it already passes. When even black or white
 * can't reach `min`, returns the end of the range.
 */
export function ensureContrast(
  hex: string,
  against: string,
  min: number,
  direction: "darker" | "lighter"
): string {
  if (contrastRatio(hex, against) >= min) {
    return hex;
  }
  const rgb = parseHex(hex);
  if (!rgb) {
    return hex;
  }
  const lch = toOklch(rgb);
  const target = direction === "darker" ? 0 : 1;
  const at = (t: number) =>
    toHex(fromOklch({ ...lch, l: lch.l + (target - lch.l) * t }));
  if (contrastRatio(at(1), against) < min) {
    return at(1);
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(at(mid), against) >= min) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return at(hi);
}
