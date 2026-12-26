export interface Row {
  about: string;
  name: string;
}

export const TODAY: Row[] = [
  { about: "As many as you like.", name: "Products" },
  { about: "One page, card details and done.", name: "Checkout" },
  {
    about: "Files land in the buyer’s library when they pay.",
    name: "File delivery",
  },
  {
    about: "Sales, customers and payouts in one place.",
    name: "Dashboard",
  },
  { about: "To your bank in 3 to 5 business days.", name: "Payouts" },
  { about: "Write to us when something’s stuck.", name: "Email support" },
];

/** From docs/specs/feature-backlog.md: not built yet. */
export const LATER: Row[] = [
  {
    about: "Four layouts, your colours, type and corners.",
    name: "Layouts and themes",
  },
  {
    about: "Say how you want your store to look, up to a monthly allowance.",
    name: "Layouts by AI",
  },
  {
    about: "Run your store on an address like shop.yourname.com.",
    name: "Your own domain",
  },
  { about: "A percentage or an amount off.", name: "Discount codes" },
  {
    about: "Others share your products and earn a cut.",
    name: "Affiliate links",
  },
  { about: "Several products together, for less.", name: "Bundles" },
  { about: "Run the store with other people.", name: "Team members" },
  { about: "Connect Flik to your own code.", name: "API and webhooks" },
  { about: "Take the Flik badge off your store.", name: "No Flik branding" },
  {
    about:
      "Once you’re selling, you can choose to pay for extra storage or AI, by what you use.",
    name: "More room when you want it",
  },
];
