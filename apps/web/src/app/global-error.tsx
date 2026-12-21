"use client";

import { PageError } from "@/components/shared/page-error";
import "./globals.css";

/** Replaces the root layout when it throws, so it brings its own page. */
export default function GlobalError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">
        <PageError {...props} />
      </body>
    </html>
  );
}
