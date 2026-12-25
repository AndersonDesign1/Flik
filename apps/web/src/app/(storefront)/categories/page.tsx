import type { Metadata } from "next";
import { Lift } from "@/components/browse/lift";
import { Screens } from "@/components/landing/screens";

export const metadata: Metadata = {
  title: "Categories · Flik",
  description:
    "Templates, courses, eBooks, software, design assets and more, one department each.",
};

export default function CategoriesPage() {
  return (
    <>
      <Screens />
      <Lift />
    </>
  );
}
