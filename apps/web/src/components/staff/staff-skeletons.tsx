import { Skeleton } from "@/components/ui/skeleton";

const CARD_KEYS = ["first", "second", "third"];

function Loading() {
  return (
    <span className="sr-only" role="status">
      Loading…
    </span>
  );
}

/** A stat strip over a row of cards, like the staff and admin overviews. */
export function OverviewSkeleton({ cards }: { cards: 2 | 3 }) {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <Loading />
      <Skeleton className="h-28" />
      <div
        className={
          cards === 3
            ? "grid gap-6 lg:grid-cols-3"
            : "grid gap-6 lg:grid-cols-2"
        }
      >
        {CARD_KEYS.slice(0, cards).map((key) => (
          <Skeleton className="h-80" key={key} />
        ))}
      </div>
    </div>
  );
}

/** A stat strip over one table card, like the staff list pages. */
export function TableSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <Loading />
      <Skeleton className="h-28" />
      <Skeleton className="h-112" />
    </div>
  );
}
