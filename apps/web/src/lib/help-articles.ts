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
    question: "Can customers pay in their own currency?",
    answer:
      "Yes, once you add a price in it to the product. Customers in that country see it first. Naira is paid by Nigerian card, bank transfer or OPay, and OPay payments can’t be refunded. Cedis, shillings, francs and kwacha are paid by mobile money. Pounds, euros, Canadian and Australian dollars are paid by card. Without a price for their country, customers pay in US dollars.",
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
      "Add your bank in Payouts. Until you do, your earnings wait in your balance. Naira sales reach you in naira, and sales in every other currency in US dollars.",
  },
  {
    id: "fees",
    topic: "Getting paid",
    question: "What does Flik charge?",
    answer: `There’s no monthly fee. On card sales Flik keeps ${FEE_WORDS.USD.first} of each one, then ${FEE_WORDS.USD.drops} in 30 days. In pounds, euros and other card currencies the fixed part is 0.50 of that currency. On naira sales it’s ${FEE_WORDS.NGN.first}, or ${FEE_WORDS.NGN.small}, then ${FEE_WORDS.NGN.drops}. On mobile money sales it’s ${FEE_WORDS.MOBILE.first}, then ${FEE_WORDS.MOBILE.drops}. Card and mobile money sales count together. Billing shows what you’ve paid.`,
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
