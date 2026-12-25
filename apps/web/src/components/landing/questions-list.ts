import type { PropName } from "@/components/landing/prop-sizes";

/** Kept in step with the answers on the pricing page (pricing/answers.tsx). */
export const QUESTIONS: {
  answer: string;
  prop: PropName;
  question: string;
}[] = [
  {
    answer:
      "Files, courses and memberships. Prints and merch too, if you ship them yourself.",
    prop: "toolbox",
    question: "What can I sell?",
  },
  {
    answer:
      "3 to 5 business days on Starter. Within 24 hours on Pro and Business.",
    prop: "piggy",
    question: "When do I get paid?",
  },
  {
    answer:
      "Yes, on Pro and Business. Connect a domain like shop.yourname.com and your store runs on it.",
    prop: "door",
    question: "Can I use my own domain?",
  },
  {
    answer:
      "You set the policy. When you approve a refund, Flik returns the money to your customer for you.",
    prop: "boomerang",
    question: "How do refunds work?",
  },
];
