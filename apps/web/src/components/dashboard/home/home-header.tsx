"use client";

import { useEffect, useState } from "react";
import { firstName, greeting } from "@/lib/seller-home";

interface HomeHeaderProps {
  name?: string | null;
}

/**
 * "Good evening, Andy" and which month the numbers below cover. Both are
 * set after mount, from the seller's own clock, so the server and the
 * browser never disagree. The page's actions live in the top bar.
 */
export function HomeHeader({ name }: HomeHeaderProps) {
  const [hello, setHello] = useState("Welcome back");
  const [month, setMonth] = useState<string | null>(null);
  useEffect(() => {
    const now = new Date();
    setHello(greeting(now.getHours()));
    setMonth(now.toLocaleString("en-US", { month: "long" }));
  }, []);
  const first = firstName(name);
  const title = first ? `${hello}, ${first}` : hello;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="text-title-1 text-balance">
        {title}
      </h2>
      <p className="text-body-sm text-muted-foreground min-h-5 text-pretty">
        {month ? `Here’s how ${month} is going.` : null}
      </p>
    </div>
  );
}
