import type { GoodId } from "@/components/landing/goods";

/** Kept in step with the answers on the pricing page (storefront/faq.tsx). */
export const QUESTIONS: {
  answer: string;
  good: GoodId;
  question: string;
}[] = [
  {
    answer:
      "Files, courses and memberships. Prints and merch too, if you ship them yourself.",
    good: "box",
    question: "What can I sell?",
  },
  {
    answer:
      "3 to 5 business days on Starter. Within 24 hours on Pro and Business.",
    good: "book",
    question: "When do I get paid?",
  },
  {
    answer:
      "Yes, on Pro and Business. Connect a domain like shop.yourname.com and your store runs on it.",
    good: "font",
    question: "Can I use my own domain?",
  },
  {
    answer:
      "You set the policy. When you approve a refund, Flik returns the money to your customer for you.",
    good: "cass",
    question: "How do refunds work?",
  },
];
