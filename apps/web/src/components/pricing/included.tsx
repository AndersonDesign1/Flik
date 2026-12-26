import { CheckIcon as Check } from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import type { Row } from "./included-list";
import { LATER, TODAY } from "./included-list";

function Rows({ planned = false, rows }: { planned?: boolean; rows: Row[] }) {
  return (
    <ul className="grid gap-x-10 md:grid-cols-2">
      {rows.map(({ about, name }) => (
        <li
          className="border-border flex items-start gap-3 border-t py-4"
          key={name}
        >
          {planned ? null : (
            <Check
              aria-hidden
              className="text-foreground text-title-3 h-lh w-5 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-title-3 flex flex-wrap items-center gap-2">
              {name}
              {planned ? <Badge variant="secondary">Planned</Badge> : null}
            </p>
            <p className="text-body-sm text-muted-foreground text-pretty">
              {about}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** What every store has, with everything that isn't built yet marked so. */
export function Included() {
  return (
    <section
      aria-labelledby="included-title"
      className="bg-background relative flex flex-col gap-12 px-4 pt-28 pb-20 lg:px-[max(24px,calc((100vw-1080px)/2))]"
      data-screen
      id="included"
    >
      <div className="flex flex-col gap-4">
        <h2
          className="font-display text-display-lg lg:text-display-2xl text-balance"
          id="included-title"
        >
          Every store gets all of it
        </h2>
        <p className="text-body lg:text-body-lg text-muted-foreground max-w-xl text-pretty">
          There are no plans to pick between. Your first store has the same
          tools as our busiest one.
        </p>
      </div>
      <Rows rows={TODAY} />
      <div className="flex flex-col gap-6">
        <h3 className="text-title-1 text-balance">
          We’re still building these
        </h3>
        <Rows planned rows={LATER} />
      </div>
    </section>
  );
}
