/** Digits as someone would write them with a marker, in boxes of 60 by 100. */
const STROKES: Record<string, string[]> = {
  $: [
    "M50 24 C40 8 10 12 14 34 C18 52 52 48 52 70 C52 92 18 94 8 78",
    "M32 2 L28 104",
  ],
  ".": ["M12 90 L16 94"],
  "0": [
    "M30 8 C8 8 6 40 8 60 C10 90 24 94 32 93 C52 91 55 62 54 42 C53 18 44 8 28 8",
  ],
  "1": ["M14 28 L32 8 L31 94"],
  "2": ["M10 28 C12 6 50 2 50 30 C50 54 20 70 8 92 C24 88 40 94 56 90"],
  "3": [
    "M10 16 C24 2 50 6 48 26 C47 42 32 46 24 46 C42 46 56 54 54 72 C52 96 18 98 8 82",
  ],
  "4": ["M38 8 C30 30 18 48 8 62 L58 60", "M42 40 L40 96"],
  "5": ["M50 10 L18 10 L14 44 C30 34 54 42 54 66 C54 94 20 100 8 82"],
  "6": ["M46 8 C24 20 8 46 10 70 C12 98 52 98 52 70 C52 48 20 46 11 66"],
  "7": ["M8 12 L54 10 C42 34 30 60 24 96"],
  "8": [
    "M50 20 C46 4 12 6 14 26 C16 46 54 50 52 74 C50 98 8 98 10 74 C12 52 48 46 50 20",
  ],
  "9": ["M50 26 C46 4 10 8 12 34 C14 56 48 52 50 28 C50 56 46 80 38 96"],
};

const NARROW: Record<string, number> = { ".": 30, "1": 50 };

export interface Stroke {
  d: string;
  /** How far along the line this character starts. */
  x: number;
}

/** A price as pen strokes, and how wide it came out. */
export function write(text: string): { strokes: Stroke[]; width: number } {
  let x = 0;
  const strokes: Stroke[] = [];
  for (const letter of text) {
    for (const d of STROKES[letter] ?? []) {
      strokes.push({ d, x });
    }
    x += NARROW[letter] ?? 72;
  }
  return { strokes, width: Math.max(1, x) };
}
