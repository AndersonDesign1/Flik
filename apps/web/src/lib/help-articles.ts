import { FEE_WORDS } from "@/lib/fee-words";

export interface HelpArticle {
  answer: string;
  id: string;
  question: string;
  topic: "Products" | "Your store" | "Getting paid" | "Buyers";
}

/**
 * Short answers to what sellers ask most. Each one describes how Flik works
 * today, so update it when the feature changes.
 */
export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "first-product",
    topic: "Products",
    question: "How do I add my first product?",
    answer:
      "Press New product, add a name, a price and the files buyers get. Publish it to show it on your store, or save a draft to finish later.",
  },
  {
    id: "naira-price",
    topic: "Products",
    question: "Can customers pay in naira?",
    answer:
      "Yes, once you add a price in naira to the product. Customers in Nigeria then see that price and pay by Nigerian card, bank transfer or OPay. OPay payments can’t be refunded. Without one, the product sells in dollars only.",
  },
  {
    id: "edit-product",
    topic: "Products",
    question: "How do I change or remove a product?",
    answer:
      "Open Products and press Manage on the product to edit it or delete it. A product with sales is archived instead, so its buyers keep their downloads.",
  },
  {
    id: "share-store",
    topic: "Your store",
    question: "How do people find my store?",
    answer:
      "Press Copy store link in the top bar, or the link icon on a phone, and share it anywhere. Your published products are listed on that page.",
  },
  {
    id: "store-name",
    topic: "Your store",
    question: "How do I change my store’s name?",
    answer:
      "Open Store settings, change the name or description and save. Buyers see the change on your store page straight away.",
  },
  {
    id: "get-paid",
    topic: "Getting paid",
    question: "How do I get paid?",
    answer:
      "Add your bank in Payouts. Until you do, your earnings wait in your balance.",
  },
  {
    id: "fees",
    topic: "Getting paid",
    question: "What does Flik charge?",
    answer: `There’s no monthly fee. On dollar sales Flik keeps ${FEE_WORDS.USD.first} of each one, then ${FEE_WORDS.USD.drops} in 30 days. On naira sales it’s ${FEE_WORDS.NGN.first}, or ${FEE_WORDS.NGN.small}, then ${FEE_WORDS.NGN.drops}. Billing shows what you’ve paid.`,
  },
  {
    id: "buyer-files",
    topic: "Buyers",
    question: "Where do buyers get their files?",
    answer:
      "After paying, buyers find the product in their Library, where each file has a Download button.",
  },
  {
    id: "customers",
    topic: "Buyers",
    question: "Where can I see who bought from me?",
    answer:
      "Customers lists everyone who has paid, with their orders and what they spent. You can export the list as a spreadsheet.",
  },
];

const SPACES = /\s+/u;

/** Articles whose question, answer or topic holds every word typed. */
export function searchHelp(articles: HelpArticle[], query: string) {
  const words = query.toLowerCase().split(SPACES).filter(Boolean);
  if (words.length === 0) {
    return articles;
  }
  return articles.filter((article) => {
    const text =
      `${article.question} ${article.answer} ${article.topic}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
