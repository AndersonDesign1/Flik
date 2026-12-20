import { Card } from "@/components/ui/card";

export interface Stat {
  /** What the number counts, in a few words. */
  caption: string;
  label: string;
  value: string;
}

/** A few plain numbers in one card, for pages that don't need lines. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <Card className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div className="flex min-w-0 flex-col gap-1" key={stat.label}>
          <p className="text-body-sm text-muted-foreground truncate">
            {stat.label}
          </p>
          <p className="text-title-2 truncate tabular-nums">{stat.value}</p>
          <p className="text-caption text-muted-foreground">{stat.caption}</p>
        </div>
      ))}
    </Card>
  );
}
