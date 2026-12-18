import { FeatureDetailSection } from "@/components/marketing/feature-detail-section";
import { FeatureGrid } from "@/components/marketing/feature-grid";
import { FeatureHero } from "@/components/marketing/feature-hero";
import { FinalCTA } from "@/components/storefront/final-cta";

export const metadata = {
  title: "Features · Flik",
  description:
    "Checkout, delivery, tax and payouts, handled. See what you get on every Flik plan.",
};

export default function FeaturesPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <FeatureHero
        badge="Features"
        subtitle="Checkout, delivery, tax and payouts, handled. Here's what you get on every plan, and what Pro and Business add."
        title="Sell more. Manage less."
      />

      {/* Categories & Deep Dives */}
      <div className="flex flex-col gap-8 lg:gap-16">
        {/* Category 1: Payments & Revenue */}
        <FeatureDetailSection
          category="Payments"
          description="Customers pay with a card, Apple Pay or Google Pay. Flik works out the sales tax, takes its fee and sends the rest to your bank."
          features={[
            "Flik-Speed payouts within 24 hours on Pro and Business",
            "Sales tax and VAT worked out at checkout",
            "Standard payouts in 3–5 business days",
            "Apple Pay and Google Pay",
          ]}
          imageAlt="Payments dashboard showing revenue and payouts"
          imagePath="/payments-mockup.png"
          title="Money in your bank, fast."
        />

        {/* Category 2: Global Operations */}
        <FeatureDetailSection
          category="Selling worldwide"
          description="Customers see prices in their own currency and a checkout in their own language. You see every sale in yours."
          features={[
            "Prices shown in your customer's currency",
            "Checkout in your customer's language",
            "Fraud checks on every order",
            "Product pages ready for search engines",
          ]}
          imageAlt="Global map showing sales distribution"
          imagePath="/global-map-mockup.png"
          reversed
          title="Sell to customers anywhere."
        />

        {/* Category 3: Creator Experience */}
        <FeatureDetailSection
          category="Your store"
          description="Add your logo, colours and domain. Sell downloads and physical products side by side, and let customers find everything in their library."
          features={[
            "Your own domain on Pro and Business",
            "Your logo and colours, no code",
            "Secure download links for every order",
            "Digital and physical products in one store",
          ]}
          imageAlt="Clean dashboard interface for creators"
          imagePath="/creator-dashboard-mockup.png"
          title="A store that looks like you."
        />
      </div>

      {/* Secondary Feature Grid for smaller details */}
      <div className="border-border mt-20 border-t">
        <FeatureGrid />
      </div>

      <FinalCTA />
    </div>
  );
}
