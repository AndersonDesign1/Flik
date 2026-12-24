/** The jobs every store has, in the order they come up. */
export const FOLDERS = [
  { ground: "bg-tint-peach text-tint-foreground", id: "sell", name: "Sell" },
  {
    ground: "bg-tint-blue text-tint-foreground",
    id: "deliver",
    name: "Deliver",
  },
  {
    ground: "bg-tint-sun text-tint-foreground",
    id: "get-paid",
    name: "Get paid",
  },
  {
    ground: "bg-tint-pink text-tint-foreground",
    id: "look-good",
    name: "Look good",
  },
  {
    ground: "bg-shelf text-shelf-foreground",
    id: "keep-count",
    name: "Keep count",
  },
] as const;
