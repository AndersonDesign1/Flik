import type { Metadata } from "next";
import { DemoEntry } from "@/components/auth/demo-entry";

export const metadata: Metadata = {
  title: "Try the Flik demo",
  description:
    "Explore Flik as a busy creator: a year of made-up sales, customers and payouts, with buying, staff and admin tools to try.",
};

export default function DemoPage() {
  return <DemoEntry />;
}
