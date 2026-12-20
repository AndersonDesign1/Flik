import { FlikLoader } from "@/components/brand/flik-loader";
import { FlikLogo, FlikMark } from "@/components/brand/flik-logo";
import { cn } from "@/lib/utils";

const TILES = [
  { name: "On canvas", tile: "bg-muted", tone: "brand" },
  { name: "On violet", tile: "bg-logo-tile", tone: "on-brand" },
  { name: "On ink", tile: "bg-logo-ink", tone: "on-ink" },
  { name: "One colour", tile: "bg-card border border-border", tone: "mono" },
] as const;

const RULES = [
  ["Clear space", "Keep 0.375 of the mark clear on every side."],
  ["Smallest", "Mark 16px, logo 88px wide."],
  ["Small cut", "At 24px and under the gap opens and the card turns 10°."],
  ["Don’t", "Stretch, turn, recolour, outline or shadow it."],
] as const;

const FILES = [
  "flik-logo.svg",
  "flik-logo-white.svg",
  "flik-logo-stacked.svg",
  "flik-mark.svg",
  "flik-mark-small.svg",
  "flik-app-icon.svg",
] as const;

/** The flicked card mark, its versions and the rules that keep it sharp. */
export function BrandSection() {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TILES.map((item) => (
          <figure className="flex flex-col gap-2" key={item.name}>
            <div
              className={cn(
                "flex aspect-square items-center justify-center rounded-xl",
                item.tile
              )}
            >
              <FlikMark size={96} tone={item.tone} />
            </div>
            <figcaption className="text-body-sm text-muted-foreground">
              {item.name}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="border-border bg-card flex flex-wrap items-end gap-10 rounded-xl border p-8">
        <FlikLogo height={40} />
        <FlikLogo height={24} />
        <FlikLogo height={16} />
        <div className="flex items-end gap-4">
          <FlikMark label="Flik, 24px" size={24} />
          <FlikMark label="Flik, 16px" size={16} />
        </div>
        <FlikLoader size={48} />
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        {RULES.map(([term, text]) => (
          <div className="flex flex-col gap-1" key={term}>
            <dt className="text-body-sm font-medium">{term}</dt>
            <dd className="text-body-sm text-muted-foreground text-pretty">
              {text}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2">
        <h3 className="text-title-3">Files</h3>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {FILES.map((file) => (
            <li key={file}>
              <a
                className="text-body-sm text-link inline-flex min-h-11 items-center font-mono underline-offset-4 hover:underline"
                download
                href={`/brand/${file}`}
              >
                {file}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
