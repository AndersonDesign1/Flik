import Image from "next/image";
import type { ReactNode } from "react";
import type { GoodId } from "@/components/landing/goods";
import { goodImage } from "@/components/landing/goods";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";
import screen from "./screen.module.css";

function Goods({ ids }: { ids: GoodId[] }) {
  return (
    <span className={styles.goods}>
      {ids.map((id) => (
        <Image
          alt=""
          height={160}
          key={id}
          sizes="120px"
          src={goodImage(id)}
          width={160}
        />
      ))}
    </span>
  );
}

const KEYS = [
  { cut: "v10h9v8h-9", fill: "var(--violet-300)" },
  { cut: "v7h7v7h-7v7h9v6h-9", fill: "var(--tint-peach)" },
  { cut: "v6h9v13h-9", fill: "var(--tint-pink)" },
];

function Keys() {
  return (
    <svg aria-hidden className={styles.keys} viewBox="0 0 132 112">
      {KEYS.map(({ cut, fill }, place) => (
        <g
          fill={fill}
          key={fill}
          transform={`translate(46 0) rotate(${32 - place * 32} 20 22)`}
        >
          <path
            d="M20 4a18 18 0 1 1 0 36 18 18 0 0 1 0-36Zm0 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"
            fillRule="evenodd"
          />
          <path d={`M15 36h10v36${cut}v14l-5 5-5-5Z`} />
        </g>
      ))}
    </svg>
  );
}

/** What needs no showing, set large, with its picture in the line. */
const ALSO: { name: string; plan?: string; show?: ReactNode }[] = [
  { name: "Unlimited products", show: <Goods ids={["cass", "book"]} /> },
  { name: "Digital and physical" },
  { name: "Once or as a membership" },
  {
    name: "Refunds on your terms",
    show: <span className={cn(styles.stamp, "font-display")}>Refunded</span>,
  },
  {
    name: "Bundles",
    plan: "Pro and Business",
    show: <Goods ids={["box", "font"]} />,
  },
  {
    name: "Affiliate links",
    plan: "Pro and Business",
    show: (
      <span className={cn(styles.ticket, "font-display tabular-nums")}>
        <span>80%</span>
        <span>20%</span>
      </span>
    ),
  },
  { name: "Customer emails", plan: "Pro and Business" },
  { name: "Team members", plan: "Business", show: <Keys /> },
  { name: "API and webhooks", plan: "Business" },
  { name: "Audit log", plan: "Business" },
];

export function AlsoInTheBox() {
  return (
    <ul className={cn(screen.screen, styles.also, "font-display")} data-screen>
      {ALSO.map(({ name, plan, show }) => (
        <li key={name}>
          <span className={styles.name}>{name}</span>
          {show ? (
            <span aria-hidden className={styles.show}>
              {show}
            </span>
          ) : null}
          {plan ? (
            <span className="bg-card text-foreground text-label rounded-sm px-2 py-0.5 font-sans whitespace-nowrap">
              {plan}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
