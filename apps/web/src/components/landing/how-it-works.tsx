import { HowStory } from "@/components/landing/how-story";

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-title"
      className="bg-shelf-muted text-tint-foreground scroll-mt-16"
      id="how"
    >
      <HowStory>
        <h2
          className="font-display text-display-lg lg:text-display-xl max-w-[8em] text-balance"
          id="how-title"
        >
          From file to first sale
        </h2>
      </HowStory>
    </section>
  );
}
