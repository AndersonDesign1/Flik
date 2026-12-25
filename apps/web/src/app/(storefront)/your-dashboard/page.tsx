import type { Metadata } from "next";
import { Screens } from "@/components/landing/screens";
import { Counter } from "@/components/your-dashboard/counter";
import { FindIt } from "@/components/your-dashboard/find-it";
import { HaveAGo } from "@/components/your-dashboard/have-a-go";
import { LiveStore } from "@/components/your-dashboard/live-store";
import { Roles } from "@/components/your-dashboard/roles";
import { Tour } from "@/components/your-dashboard/tour";

export const metadata: Metadata = {
  title: "Your dashboard · Flik",
  description:
    "See who’s in your store right now, what came in and who can do what. Look around Flik’s dashboard, then open the demo.",
};

export default function YourDashboardPage() {
  return (
    <>
      <Screens />
      <Counter />
      <LiveStore />
      <Tour />
      <Roles />
      <FindIt />
      <HaveAGo />
    </>
  );
}
