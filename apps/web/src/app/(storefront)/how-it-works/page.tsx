import {
  ArrowRightIcon as ArrowRight,
  CheckCircleIcon as CheckCircle2,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "How it works · Flik",
  description:
    "From file to first sale in three steps: add a product, make the store yours, share your link.",
};

const STEPS = [
  {
    number: "01",
    title: "Add a product",
    description:
      "Upload a file, write a description and set a price. Downloads, memberships and physical products all work the same way.",
  },
  {
    number: "02",
    title: "Make the store yours",
    description:
      "Add your logo and colours. Pro and Business can use their own domain. No code.",
  },
  {
    number: "03",
    title: "Share your link and get paid",
    description:
      "Post your store link anywhere. Flik takes the payment, delivers the file and sends your money to your bank.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-24 pt-24 pb-12 lg:pt-32 lg:pb-24">
      {/* Hero Section */}
      <div className="mx-auto max-w-4xl px-6 text-center">
        <h1 className="font-display text-foreground text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          From file to first sale{" "}
          <span className="text-primary-violet">in three steps.</span>
        </h1>
        <p className="text-muted-foreground mt-6 text-lg lg:text-xl">
          No code, no setup calls, no monthly fee to start. Most stores are
          ready before your coffee gets cold.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Button
            asChild
            className="h-12 rounded-full px-8 text-base"
            size="lg"
          >
            <Link href="/signup">Start selling</Link>
          </Button>
        </div>
      </div>

      {/* Steps Section */}
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-12 md:grid-cols-3">
          {STEPS.map((step) => (
            <div className="relative flex flex-col gap-6" key={step.number}>
              <span className="text-primary-violet/10 text-6xl font-bold tabular-nums">
                {step.number}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-foreground text-2xl font-bold tracking-tight">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Proof/Trust Section */}
      <div className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
            <div className="flex flex-col gap-8">
              <h2 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                Built for your first $1,000, and your next.
              </h2>
              <ul className="flex flex-col gap-4">
                {[
                  "Free plan with no monthly fee",
                  "Flik-Speed payouts within 24 hours on Pro",
                  "Sales tax worked out at checkout",
                  "Fraud checks on every order",
                ].map((item) => (
                  <li
                    className="text-muted-foreground flex items-center gap-3 text-lg"
                    key={item}
                  >
                    <CheckCircle2 className="text-primary-violet size-6" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="flex">
                <Button
                  asChild
                  className="h-12 rounded-full px-8 font-medium"
                  variant="outline"
                >
                  <Link className="flex items-center gap-2" href="/signup">
                    Start selling <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="border-border bg-card shadow-primary-violet/10 relative aspect-video overflow-hidden rounded-2xl border shadow-2xl">
                <Image
                  alt="The Flik dashboard showing sales and payouts"
                  className="h-full w-full object-cover"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  src="/creator-dashboard-mockup.png"
                />
              </div>
              <div className="from-primary-violet-50 via-secondary-magenta-50 to-primary-violet-50 absolute -right-8 -bottom-8 -left-8 -z-10 h-32 rounded-3xl bg-gradient-to-r blur-2xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
