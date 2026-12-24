import type { Metadata } from "next";
import { Screens } from "@/components/landing/screens";
import { Counter } from "@/components/your-dashboard/counter";
import { FindIt } from "@/components/your-dashboard/find-it";
import { HaveAGo } from "@/components/your-dashboard/have-a-go";
import { Roles } from "@/components/your-dashboard/roles";
import { Tour } from "@/components/your-dashboard/tour";

export const metadata: Metadata = {
  title: "Your dashboard · Flik",
  description:
    "See what came in, open an order and find out who can do what. Look around Flik’s dashboard, then open the demo.",
};

export default function YourDashboardPage() {
  return (
    <>
      <Screens />
      <Counter />
      <Tour />
      <Roles />
      <FindIt />
      <HaveAGo />
    </>
  );
}
