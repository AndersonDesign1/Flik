import Link from "next/link";
import { FlikLogo } from "@/components/brand/flik-logo";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./not-found.module.css";

export const metadata = { title: "Page not found · Flik" };

/** One sock on the line. The other one, like the page, is gone. */
export default function NotFound() {
  return (
    <main className="bg-tint-pink text-tint-foreground relative isolate flex min-h-dvh flex-col overflow-clip px-4 py-5 lg:px-10 lg:py-8">
      <Link className="flex min-h-11 items-center self-start" href="/">
        <FlikLogo height={28} />
      </Link>
      <div className="mt-auto flex flex-col items-start gap-6">
        <h1 className={cn(scene.giant, styles.title, "font-display")}>
          <span>Lost</span>
          <span>the pair</span>
        </h1>
        <p className="text-body-lg max-w-sm text-pretty">
          This page isn’t here. It may have moved, or the link is missing a
          letter.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/">Go home</Link>
          </Button>
          <Button asChild size="lg" variant="quiet">
            <Link href="/search">Browse products</Link>
          </Button>
        </div>
      </div>
      <div aria-hidden className={styles.sock}>
        <Prop name="sock" preload sizes="(min-width: 1024px) 30vw, 46vw" />
      </div>
    </main>
  );
}
