import {
  CheckIcon as Check,
  MinusIcon as Minus,
} from "@phosphor-icons/react/ssr";
import { PLAN_IDS, PLANS } from "@/components/landing/pricing-plans";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Has, Row } from "./plan-list";
import { LATER, TODAY } from "./plan-list";

function Value({ has }: { has: Has }) {
  if (typeof has === "string") {
    return <span className="text-label tabular-nums">{has}</span>;
  }
  const Icon = has ? Check : Minus;
  return (
    <>
      <Icon
        aria-hidden
        className={
          has
            ? "text-foreground mx-auto size-5"
            : "text-muted-foreground mx-auto size-5"
        }
      />
      <span className="sr-only">{has ? "Included" : "Not included"}</span>
    </>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return rows.map(({ about, has, name, planned }) => (
    <TableRow key={name}>
      <TableHead className="h-auto whitespace-normal" scope="row">
        <span className="text-title-3 text-foreground flex flex-wrap items-center gap-2 pt-4 text-start font-sans tracking-normal normal-case">
          {name}
          {planned ? <Badge variant="secondary">Planned</Badge> : null}
        </span>
        <span className="text-body-sm text-muted-foreground block pb-4 text-start font-sans font-normal tracking-normal text-pretty normal-case max-md:hidden">
          {about}
        </span>
      </TableHead>
      {PLAN_IDS.map((id) => (
        <TableCell className="whitespace-normal" key={id}>
          <span className="flex justify-center text-center">
            <Value has={has[id]} />
          </span>
        </TableCell>
      ))}
    </TableRow>
  ));
}

/** What's in each plan, with everything that isn't built yet marked so. */
export function PlanTable() {
  return (
    <section
      aria-labelledby="compare-title"
      className="bg-background relative px-4 pt-28 pb-20 lg:px-[max(24px,calc((100vw-1080px)/2))]"
      data-screen
      id="compare"
    >
      <h2
        className="font-display text-display-lg lg:text-display-2xl pb-8 text-balance"
        id="compare-title"
      >
        What’s in each one
      </h2>
      <Table>
        <TableCaption className="sr-only">
          What each plan includes, today and later
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-2/5" scope="col">
              Today
            </TableHead>
            {PLAN_IDS.map((id) => (
              <TableHead className="w-1/5" key={id} scope="col">
                <span className="block text-center">{PLANS[id].name}</span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <Rows rows={TODAY} />
        </TableBody>
        <TableHeader>
          <TableRow>
            <TableHead colSpan={4} scope="colgroup">
              Later. We’re still building these
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <Rows rows={LATER} />
        </TableBody>
      </Table>
    </section>
  );
}
