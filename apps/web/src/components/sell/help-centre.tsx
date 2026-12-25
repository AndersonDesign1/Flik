"use client";

import {
  ChatCircleIcon as Chat,
  QuestionIcon as Question,
  MagnifyingGlassIcon as Search,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile } from "@/components/ui/icon-tile";
import { Input } from "@/components/ui/input";
import { HELP_ARTICLES, searchHelp } from "@/lib/help-articles";

/** Short answers you can search, and a way to ask when none fits. */
export function HelpCentre({
  feedbackHref,
}: {
  feedbackHref: "/feedback" | "/sell/feedback";
}) {
  // In the address, so a reload or a shared link keeps the same answers.
  const [query, setQuery] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions({ history: "replace" })
  );
  const results = searchHelp(HELP_ARTICLES, query);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Input
        aria-label="Search help"
        icon={Search}
        onChange={(event) => setQuery(event.target.value || null)}
        placeholder="Search help, like “payouts”…"
        type="search"
        value={query}
      />

      <p aria-live="polite" className="sr-only">
        {query ? `${results.length} answers found` : ""}
      </p>

      {results.length > 0 ? (
        <Card>
          <Accordion type="single">
            {results.map((article) => (
              <AccordionItem key={article.id} value={article.id}>
                <AccordionTrigger>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-caption text-muted-foreground font-mono tracking-[0.08em] uppercase">
                      {article.topic}
                    </span>
                    <span className="text-body-sm text-pretty">
                      {article.question}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-body-sm text-muted-foreground text-pretty">
                    {article.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      ) : (
        <EmptyState
          description="Try other words, or tell us what you were looking for."
          icon={Question}
          title="No answers match that"
        />
      )}

      <Card className="flex flex-wrap items-center gap-4">
        <IconTile icon={Chat} size="md" tone="violet" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-title-3">Still stuck?</h2>
          <p className="text-body-sm text-muted-foreground text-pretty">
            Send us a note and the Flik team will read it.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={feedbackHref}>Send feedback</Link>
        </Button>
      </Card>
    </div>
  );
}
