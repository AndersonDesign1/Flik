import type { Metadata } from "next";
import { Suspense } from "react";
import { Browse } from "@/components/browse/browse";
import { ShelvesSkeleton } from "@/components/browse/shelves";
import { Screens } from "@/components/landing/screens";

export const metadata: Metadata = {
  title: "Browse products · Flik",
  description:
    "Templates, courses, eBooks, software and design assets from independent creators, ready to download.",
};

export default function SearchPage() {
  return (
    <>
      <Screens />
      {/* The URL is only known in the browser. */}
      <Suspense fallback={<ShelvesSkeleton />}>
        <Browse />
      </Suspense>
    </>
  );
}
