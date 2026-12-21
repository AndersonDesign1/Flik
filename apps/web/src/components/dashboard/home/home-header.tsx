"use client";

import { useEffect, useState } from "react";
import { firstName, greeting } from "@/lib/seller-home";

interface HomeHeaderProps {
  /** The window the numbers below cover. */
  days: number;
  name?: string | null;
}

/**
 * "Good evening, Andy" and which days the numbers below cover. The
 * greeting is set after mount, from the seller's own clock, so the server
 * and the browser never disagree. The page's actions live in the top bar.
 */
export function HomeHeader({ days, name }: HomeHeaderProps) {
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => {
    setHello(greeting(new Date().getHours()));
  }, []);
  const first = firstName(name);
  const title = first ? `${hello}, ${first}` : hello;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="text-title-1 text-balance">{title}</h2>
      <p className="text-body-sm text-muted-foreground text-pretty">
        Here’s how your last {days} days went.
      </p>
    </div>
  );
}
