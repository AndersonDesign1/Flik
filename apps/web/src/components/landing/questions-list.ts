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
      "3 to 5 business days after a sale. Add your bank once and it goes there.",
    prop: "piggy",
    question: "When do I get paid?",
  },
  {
    answer:
      "Not yet. We’re building it for every store, and yours lives at flikapp.xyz until then.",
    prop: "door",
    question: "Can I use my own domain?",
  },
  {
    answer:
      "You set the policy. When you approve a refund, Flik returns the money to your customer for you. OPay payments can’t be refunded.",
    prop: "boomerang",
    question: "How do refunds work?",
  },
];
