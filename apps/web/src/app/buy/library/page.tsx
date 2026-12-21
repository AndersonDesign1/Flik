"use client";

import {
  DownloadSimpleIcon as Download,
  FileTextIcon as FileText,
  CircleNotchIcon as Loader2,
  PackageIcon as Package,
} from "@phosphor-icons/react/ssr";
import { useConvex, useQuery } from "convex/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export default function LibraryPage() {
  const library = useQuery(api.payments.listMyLibrary);
  const convex = useConvex();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async (productId: Id<"products">, fileIndex: number) => {
    const key = `${productId}:${fileIndex}`;
    setDownloading(key);
    setError(null);
    try {
      const url = await convex.query(api.payments.getMyDownloadUrl, {
        productId,
        fileIndex,
      });
      if (url) {
        window.open(url, "_blank", "noopener");
      } else {
        setError("We couldn’t find that file. Try again.");
      }
    } catch {
      setError("We couldn’t start the download. Try again.");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <p
          className="bg-danger-subtle text-danger rounded-lg px-3 py-2 text-sm"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {library === undefined ? (
        <div aria-busy className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only" role="status">
            Loading your library…
          </span>
          {["card-1", "card-2", "card-3"].map((key) => (
            <Skeleton className="h-64 w-full" key={key} />
          ))}
        </div>
      ) : null}

      {library?.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center gap-3 text-center">
            <Package aria-hidden className="text-muted-foreground size-8" />
            <p className="text-foreground font-medium">Nothing here yet</p>
            <p className="text-muted-foreground text-body-sm text-pretty">
              Products you buy show up here, ready to download.
            </p>
            <Button asChild variant="outline">
              <Link href="/">Browse Flik</Link>
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {library?.map((item) => (
          <Card key={item.productId} padding="none">
            <div className="bg-surface-2 relative aspect-video">
              {item.coverUrl ? (
                <Image
                  alt={item.name}
                  className="object-cover"
                  fill
                  src={item.coverUrl}
                  unoptimized
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Package className="text-muted-foreground size-10" />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 p-4">
              <div>
                <h3 className="text-foreground text-sm font-medium">
                  {item.name}
                </h3>
                <p className="text-muted-foreground text-xs">
                  {item.storeName ? `by ${item.storeName} · ` : ""}
                  Bought {dateFormatter.format(item.purchasedAt)}
                </p>
              </div>

              {item.files.length === 0 ? (
                <p className="text-muted-foreground text-caption text-pretty">
                  The seller hasn’t added files yet.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {item.files.map((file, index) => {
                    const key = `${item.productId}:${index}`;
                    return (
                      <li
                        className="flex items-center justify-between gap-2"
                        key={key}
                      >
                        <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
                          <FileText className="size-3 shrink-0" />
                          <span className="truncate">{file.fileName}</span>
                          <span className="shrink-0">
                            · {formatBytes(file.fileSize)}
                          </span>
                        </span>
                        <Button
                          aria-busy={downloading === key}
                          aria-label={`Download ${file.fileName}`}
                          className="min-h-11 shrink-0 gap-1 sm:min-h-8"
                          disabled={downloading === key}
                          onClick={() => download(item.productId, index)}
                          size="sm"
                          variant="outline"
                        >
                          {downloading === key ? (
                            <Loader2
                              aria-hidden
                              className="size-4 animate-spin"
                            />
                          ) : (
                            <Download aria-hidden className="size-4" />
                          )}
                          Download
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
