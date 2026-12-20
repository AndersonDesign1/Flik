"use client";

import {
  CheckIcon as Check,
  QuestionIcon as HelpCircle,
} from "@phosphor-icons/react/ssr";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const PLANS = [
  { key: "starter", name: "Starter" },
  { key: "pro", name: "Pro" },
  { key: "business", name: "Business" },
] as const;

interface Feature {
  business: boolean | string;
  description: string;
  name: string;
  pro: boolean | string;
  starter: boolean | string;
}

interface FeatureSection {
  category: string;
  features: Feature[];
}

const FEATURES_COMPARISON: FeatureSection[] = [
  {
    category: "Your store",
    features: [
      {
        name: "Unlimited products",
        description: "Digital and physical, as many as you like.",
        starter: true,
        pro: true,
        business: true,
      },
      {
        name: "Secure checkout",
        description: "Card, Apple Pay and Google Pay on one page.",
        starter: true,
        pro: true,
        business: true,
      },
      {
        name: "Custom themes",
        description: "Your logo, colours and layout.",
        starter: false,
        pro: "Basic",
        business: "Advanced",
      },
      {
        name: "Your own domain",
        description: "Run your store on a domain like shop.yourname.com.",
        starter: false,
        pro: true,
        business: true,
      },
      {
        name: "No Flik branding",
        description: "Remove the Flik badge from your store and emails.",
        starter: false,
        pro: "Basic",
        business: true,
      },
    ],
  },
  {
    category: "Payments and payouts",
    features: [
      {
        name: "Fee per sale",
        description: "Taken from each sale. No fee when you don't sell.",
        starter: "7%",
        pro: "5%",
        business: "3%",
      },
      {
        name: "Standard payouts",
        description: "Money reaches your bank in 3–5 business days.",
        starter: true,
        pro: true,
        business: true,
      },
      {
        name: "Flik-Speed payouts",
        description: "Money reaches your bank within 24 hours.",
        starter: false,
        pro: true,
        business: true,
      },
      {
        name: "Local currencies",
        description: "Customers see prices in their own currency.",
        starter: true,
        pro: true,
        business: true,
      },
      {
        name: "Sales tax and VAT",
        description: "Worked out at checkout for each customer's location.",
        starter: true,
        pro: true,
        business: true,
      },
    ],
  },
  {
    category: "Marketing",
    features: [
      {
        name: "Discount codes",
        description: "Percentage or fixed-amount codes.",
        starter: true,
        pro: true,
        business: true,
      },
      {
        name: "Affiliate links",
        description: "Others share your products and earn a cut of each sale.",
        starter: false,
        pro: true,
        business: true,
      },
      {
        name: "Email marketing",
        description: "Email your customers from Flik.",
        starter: false,
        pro: true,
        business: true,
      },
      {
        name: "Upsells",
        description: "Suggest a related product at checkout.",
        starter: false,
        pro: true,
        business: true,
      },
      {
        name: "Bundles",
        description: "Sell products together at a lower price.",
        starter: false,
        pro: true,
        business: true,
      },
    ],
  },
  {
    category: "Support",
    features: [
      {
        name: "Email support",
        description: "How fast we reply.",
        starter: "Standard",
        pro: "Priority",
        business: "Priority + chat",
      },
      {
        name: "API access",
        description: "Manage your store from your own code.",
        starter: false,
        pro: false,
        business: true,
      },
      {
        name: "Webhooks",
        description:
          "Get notified in your own app when a sale or payout happens.",
        starter: false,
        pro: false,
        business: true,
      },
      {
        name: "Audit log",
        description: "Who changed what in your store, and when.",
        starter: false,
        pro: false,
        business: true,
      },
    ],
  },
];

function FeatureValue({
  value,
  className,
}: {
  value: boolean | string;
  className?: string;
}) {
  if (typeof value === "boolean") {
    return value ? (
      <Check
        className={cn("text-primary-violet size-4 md:size-5", className)}
      />
    ) : (
      <span className="text-muted-foreground/50">—</span>
    );
  }
  return (
    <span
      className={cn(
        "text-foreground text-xs font-medium md:text-sm",
        className
      )}
    >
      {value}
    </span>
  );
}

function MobileFeatureValue({ value }: { value: boolean | string }) {
  if (typeof value === "boolean") {
    return value ? (
      <Check className="text-primary-violet size-4" />
    ) : (
      <span className="text-muted-foreground/50">—</span>
    );
  }
  return <span className="text-foreground text-sm font-medium">{value}</span>;
}

// Mobile compact layout component
function MobileComparisonTable() {
  return (
    <div className="flex flex-col lg:hidden">
      {FEATURES_COMPARISON.map((section, sectionIndex) => (
        <div key={section.category}>
          {/* Category Header */}
          <div
            className={`border-border bg-muted/30 border-y px-4 py-3 ${sectionIndex > 0 ? "mt-6" : ""}`}
          >
            <span className="text-primary-violet text-xs font-bold tracking-[0.15em] uppercase">
              {section.category}
            </span>
          </div>

          {/* Features in this category */}
          {section.features.map((feature, featureIndex) => (
            <div
              className={`border-border ${featureIndex < section.features.length - 1 ? "border-b" : ""}`}
              key={feature.name}
            >
              {/* Feature Name Header */}
              <div className="border-border bg-muted/10 flex items-center gap-2 border-b px-4 py-3">
                <span className="text-foreground text-sm font-semibold">
                  {feature.name}
                </span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="text-muted-foreground/50 hover:text-muted-foreground inline-flex cursor-help items-center transition-colors"
                        type="button"
                      >
                        <HelpCircle className="size-3.5" />
                        <span className="sr-only">Explain {feature.name}</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent
                      className="bg-popover text-popover-foreground max-w-[200px] border text-center shadow-sm"
                      sideOffset={8}
                    >
                      <p>{feature.description}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              {/* Plan rows for this feature */}
              {PLANS.map((plan) => (
                <div
                  className="border-border flex items-center justify-between border-b px-4 py-2.5 last:border-b-0"
                  key={plan.key}
                >
                  <span className="text-muted-foreground text-sm">
                    {plan.name}
                  </span>
                  <MobileFeatureValue
                    value={
                      feature[
                        plan.key as keyof Omit<Feature, "name" | "description">
                      ]
                    }
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// Desktop table layout component
function DesktopComparisonTable() {
  return (
    <div className="hidden w-full lg:block">
      <Table className="w-full table-fixed border-collapse text-left">
        <TableHeader>
          <TableRow className="border-border border-b-2 hover:bg-transparent">
            <TableHead className="text-foreground w-[280px] py-10 text-xl font-bold">
              Features
            </TableHead>
            <TableHead className="text-foreground w-[120px] py-10 text-center text-xl font-bold">
              Starter
            </TableHead>
            <TableHead className="text-foreground w-[120px] py-10 text-center text-xl font-bold">
              Pro
            </TableHead>
            <TableHead className="text-foreground w-[120px] py-10 text-center text-xl font-bold">
              Business
            </TableHead>
          </TableRow>
        </TableHeader>
        {FEATURES_COMPARISON.map((section) => (
          <TableBody key={section.category}>
            <TableRow className="hover:bg-transparent">
              <TableCell
                className="text-primary-violet px-2 py-16 text-sm font-bold tracking-[0.2em] uppercase"
                colSpan={4}
              >
                {section.category}
              </TableCell>
            </TableRow>
            {section.features.map((feature) => (
              <TableRow
                className="border-border hover:bg-muted/5 border-b transition-colors"
                key={feature.name}
              >
                <TableCell className="py-12 pr-6">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground text-lg font-semibold">
                      {feature.name}
                    </span>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            className="text-muted-foreground/50 hover:text-muted-foreground inline-flex cursor-help items-center transition-colors"
                            type="button"
                          >
                            <HelpCircle className="size-4" />
                            <span className="sr-only">
                              Explain {feature.name}
                            </span>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent
                          className="bg-popover text-popover-foreground max-w-[200px] border text-center shadow-sm"
                          sideOffset={8}
                        >
                          <p>{feature.description}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </TableCell>

                <TableCell className="py-12 text-center">
                  <div className="flex justify-center">
                    <FeatureValue value={feature.starter} />
                  </div>
                </TableCell>
                <TableCell className="py-12 text-center">
                  <div className="flex justify-center">
                    <FeatureValue value={feature.pro} />
                  </div>
                </TableCell>
                <TableCell className="py-12 text-center">
                  <div className="flex justify-center">
                    <FeatureValue value={feature.business} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        ))}
      </Table>
    </div>
  );
}

export function PricingComparisonTable() {
  return (
    <>
      <MobileComparisonTable />
      <DesktopComparisonTable />
    </>
  );
}
