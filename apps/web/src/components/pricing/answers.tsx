import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const ANSWERS = [
  {
    answer:
      "No. Starter has no monthly fee and needs no card, so you only pay when something sells.",
    question: "Do I pay before I sell anything?",
  },
  {
    answer:
      "Pro is free for 1 month. You add a card to start, and you can cancel before the month is over.",
    question: "How does the free month work?",
  },
  {
    answer:
      "Above $1,450 a month in sales, Pro costs you less than Starter. Above $2,500, Business does.",
    question: "When is a bigger plan worth it?",
  },
  {
    answer:
      "Within 24 hours on Pro and Business. On Starter it takes 3 to 5 business days.",
    question: "How fast do I get my money?",
  },
  {
    answer:
      "Not yet. We’re building it for Pro and Business, and your store lives at flikapp.xyz until then.",
    question: "Can I use my own domain?",
  },
];

export function Answers() {
  return (
    <section
      aria-labelledby="answers-title"
      className="bg-background relative grid min-h-svh content-center gap-8 px-4 py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:px-[max(24px,calc((100vw-1080px)/2))]"
      data-screen
      id="answers"
    >
      <h2
        className="font-display text-display-lg lg:text-display-2xl text-balance"
        id="answers-title"
      >
        Fair questions
      </h2>
      <Accordion defaultValue="0">
        {ANSWERS.map(({ answer, question }, index) => (
          <AccordionItem key={question} value={String(index)}>
            <AccordionTrigger>
              <span className="text-title-2">{question}</span>
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-body text-muted-foreground text-pretty">
                {answer}
              </p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
