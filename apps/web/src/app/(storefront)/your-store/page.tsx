import type { Metadata } from "next";
import { Screens } from "@/components/landing/screens";
import { MoveIn } from "@/components/your-store/move-in";
import { Rearrange } from "@/components/your-store/rearrange";
import { SayIt } from "@/components/your-store/say-it";
import { Studio } from "@/components/your-store/studio";

export const metadata: Metadata = {
  title: "Your store · Flik",
  description:
    "Pick a layout for your store, then its colours, type and corners. Try all four on a sample store.",
};

export default function YourStorePage() {
  return (
    <>
      <Screens />
      <Rearrange />
      <Studio />
      <SayIt />
      <MoveIn />
    </>
  );
}
