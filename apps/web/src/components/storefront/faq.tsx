"use client";

import { motion } from "motion/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import {
  createStaggerContainer,
  ENTRANCE_VARIANTS,
  STAGGERS,
} from "@/lib/design-system";

const FAQ_ITEMS = [
  {
    question: "What kind of products can I sell?",
    answer:
      "Digital products like ebooks, courses, templates, presets, music and software, sold once or as a membership. You can also sell physical products, like prints and merch, and ship them yourself.",
  },
  {
    question: "How long does it take to get paid?",
    answer:
      "Standard payouts reach your bank in 3–5 business days. On Pro and Business, Flik-Speed payouts arrive within 24 hours.",
  },
  {
    question: "What are the fees?",
    answer:
      "Starter is free with a 7% fee per sale. Pro is $29 a month and 5% per sale. Business is $79 a month and 3% per sale. You only pay the percentage when you make a sale.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "Yes, Pro is free for 1 month. You'll need a card to start the trial, and you can cancel before it ends. Starter is free with no card needed.",
  },
  {
    question: "What's the refund policy?",
    answer:
      "You set the refund policy for your products. When you approve a refund, Flik returns the money to your customer for you.",
  },
  {
    question: "Can I use my own domain?",
    answer:
      "Yes, on Pro and Business. Connect a domain like shop.yourname.com and your store runs on it.",
  },
];

export function FAQ() {
  const { ref: headerRef, isInView: headerInView } = useScrollReveal();
  const { ref: accordionRef, isInView: accordionInView } = useScrollReveal({
    threshold: 0.1,
  });

  return (
    <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-12">
        {/* Header */}
        <motion.div
          animate={headerInView ? "visible" : "hidden"}
          className="flex w-full flex-col items-center gap-4 text-center"
          initial="hidden"
          ref={headerRef}
          variants={createStaggerContainer(STAGGERS.section, 0)}
        >
          <motion.span
            className="border-border bg-muted text-muted-foreground inline-block rounded-full border px-3 py-1 text-sm font-medium"
            variants={ENTRANCE_VARIANTS.slideDown}
          >
            FAQ
          </motion.span>
          <motion.h2
            className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl"
            variants={ENTRANCE_VARIANTS.slideUp}
          >
            Frequently asked questions
          </motion.h2>
          <motion.p
            className="text-muted-foreground text-lg"
            variants={ENTRANCE_VARIANTS.fade}
          >
            The questions creators ask before their first sale.
          </motion.p>
        </motion.div>

        {/* Accordion */}
        <motion.div
          animate={
            accordionInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }
          }
          initial={{ opacity: 0, y: 20 }}
          ref={accordionRef}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <Accordion
            className="flex flex-col gap-3"
            collapsible
            defaultValue="item-0"
            type="single"
          >
            {FAQ_ITEMS.map((item, index) => (
              <AccordionItem
                className="border-border bg-card data-[state=open]:bg-primary-violet-50/30 overflow-hidden rounded-xl border px-5 transition-colors"
                key={item.question}
                value={`item-${index}`}
              >
                <AccordionTrigger className="text-foreground py-5 text-base font-medium hover:no-underline">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
