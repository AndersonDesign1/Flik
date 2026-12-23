import {
  CheckIcon as Check,
  InfoIcon as Info,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { FAQ } from "@/components/storefront/faq";
import { FinalCTA } from "@/components/storefront/final-cta";
import { PricingComparisonTable } from "@/components/storefront/pricing-comparison-table";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Pricing · Flik",
  description:
    "Start free and pay a fee only when you sell. Starter 7% per sale, Pro $29/month and 5%, Business $79/month and 3%.",
};

const PLANS = [
  {
    name: "Starter",
    description: "For your first product.",
    price: "$0",
    period: "/month",
    fee: "7% per sale",
    features: [
      "Unlimited products",
      "Digital and physical products",
      "Your logo, colours and themes",
      "Secure checkout",
      "Instant file delivery",
      "Sales dashboard",
      "Email support",
      "Payouts in 3–5 business days",
    ],
    cta: "Start free",
    href: "/signup",
    popular: false,
    color: "violet",
  },
  {
    name: "Pro",
    description:
      "For a steady income. Pays for itself above about $1,450 a month in sales.",
    price: "$29",
    period: "/month",
    fee: "5% per sale",
    features: [
      "Everything in Starter",
      "Flik-Speed payouts within 24 hours",
      "Your own domain",
      "Discount codes",
      "Affiliate links",
      "Abandoned cart emails",
      "Analytics with CSV export",
      "Priority email support",
    ],
    cta: "Try Pro free for 1 month",
    href: "/signup",
    popular: true,
    color: "magenta",
  },
  {
    name: "Business",
    description: "For a full catalogue and a team.",
    price: "$79",
    period: "/month",
    fee: "3% per sale",
    features: [
      "Everything in Pro",
      "Team members",
      "API and webhooks",
      "No Flik branding on your store",
      "Early access to new features",
    ],
    cta: "Choose Business",
    href: "/signup",
    popular: false,
    color: "dark",
  },
];

export default function PricingPage() {
  return (
    <div className="flex flex-col gap-16 pt-20 pb-12 sm:gap-24 lg:pt-32 lg:pb-24">
      {/* Hero */}
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h1 className="font-display text-foreground text-3xl font-bold tracking-tight sm:text-5xl lg:text-7xl">
          Pay when <span className="text-primary-violet">you sell.</span>
        </h1>
        <p className="text-muted-foreground mt-4 text-base sm:mt-8 sm:text-lg lg:text-xl">
          Start free and pay a fee only when you make a sale. Pro saves you
          money once you sell more than about $1,450 a month.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              className={`border-border bg-card hover:bg-primary-violet-50 relative flex flex-col rounded-2xl border p-6 shadow-sm transition-all sm:rounded-3xl sm:p-10 ${
                plan.popular
                  ? "ring-primary-violet border-transparent ring-2 lg:scale-105"
                  : ""
              }`}
              key={plan.name}
            >
              {plan.popular ? (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-brand text-brand-foreground rounded-full px-4 py-1 text-xs font-bold tracking-wider uppercase">
                    Most popular
                  </span>
                </div>
              ) : null}

              <div className="mb-6 sm:mb-8">
                <h3 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                  {plan.name}
                </h3>
                <p className="text-muted-foreground mt-1.5 text-sm sm:mt-2 sm:text-base">
                  {plan.description}
                </p>
              </div>

              <div className="border-border mb-6 border-t pt-6 sm:mb-8 sm:pt-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-foreground text-4xl font-bold tracking-tight sm:text-5xl">
                    {plan.price}
                  </span>
                  <span className="text-muted-foreground font-medium">
                    {plan.period}
                  </span>
                </div>
                <p className="text-primary-violet mt-1.5 text-sm font-medium sm:mt-2">
                  {plan.fee}
                </p>
              </div>

              <Button
                asChild
                className={`mb-6 h-11 rounded-full font-bold transition-all sm:mb-8 sm:h-12 ${
                  plan.popular
                    ? "bg-primary-violet shadow-primary-violet/20 hover:bg-primary-violet/90 shadow-lg"
                    : "border-border hover:bg-muted"
                }`}
                size="lg"
                variant={plan.popular ? "default" : "outline"}
              >
                <Link href={plan.href}>{plan.cta}</Link>
              </Button>

              <ul className="flex flex-col gap-3 sm:gap-4">
                {plan.features.map((feature) => (
                  <li
                    className="flex items-start gap-2.5 sm:gap-3"
                    key={feature}
                  >
                    <Check
                      className={`mt-0.5 size-4 shrink-0 sm:size-5 ${plan.popular ? "text-primary-violet" : "text-muted-foreground"}`}
                    />
                    <span className="text-foreground/80 text-xs leading-snug sm:text-sm">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-32 lg:py-40">
        <div className="mb-12 text-center sm:mb-24">
          <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Compare every feature
          </h2>
          <p className="text-muted-foreground mt-3 text-base sm:mt-6 sm:text-lg lg:text-xl">
            What you get on each plan.
          </p>
        </div>

        <PricingComparisonTable />
      </div>

      {/* Enterprise / Special Case */}
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="border-border bg-card relative overflow-hidden rounded-2xl border p-6 sm:rounded-3xl sm:p-12 lg:p-16">
          <div className="relative z-10 flex flex-col items-center gap-5 text-center sm:gap-8">
            <div className="bg-primary-violet/10 flex size-12 items-center justify-center rounded-xl sm:size-16 sm:rounded-2xl">
              <Info className="text-primary-violet size-6 sm:size-8" />
            </div>
            <div className="flex flex-col gap-2 sm:gap-4">
              <h2 className="text-foreground text-xl font-bold tracking-tight sm:text-3xl">
                Selling a lot?
              </h2>
              <p className="text-muted-foreground mx-auto max-w-2xl text-sm sm:text-lg">
                If you sell more than $1M a year, or you run a non-profit or a
                school, we can set a lower fee for you. Start on any plan and
                ask from your dashboard.
              </p>
            </div>
            <Button
              asChild
              className="h-10 rounded-full px-6 sm:h-12 sm:px-8"
              size="lg"
              variant="outline"
            >
              <Link href="/signup">Start free</Link>
            </Button>
          </div>
          <div className="bg-primary-violet/5 absolute top-0 right-0 hidden h-64 w-64 translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:block" />
          <div className="bg-primary-violet/5 absolute bottom-0 left-0 hidden h-48 w-48 -translate-x-1/2 translate-y-1/2 rounded-full blur-3xl sm:block" />
        </div>
      </div>

      <FAQ />
      <FinalCTA />
    </div>
  );
}
