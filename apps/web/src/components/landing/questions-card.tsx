import {
  ArrowUUpLeftIcon as TurnBack,
  ArrowsClockwiseIcon as TurnOver,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./questions.module.css";

/** A card off the shelf: the question on the front, the answer on the back. */
export function QuestionCard({
  answer,
  good,
  id,
  onTurn,
  open,
  question,
}: {
  answer: string;
  good: GoodId;
  id: string;
  onTurn: () => void;
  open: boolean;
  question: string;
}) {
  return (
    <li className={styles.card} data-open={open || undefined}>
      <h3 className={styles.press}>
        <Button
          aria-controls={id}
          aria-expanded={open}
          className="size-full"
          onClick={onTurn}
          variant="link"
        >
          <span className="sr-only">{question}</span>
        </Button>
      </h3>
      <div className={styles.flip}>
        <div
          aria-hidden
          className={cn(styles.face, styles.front, GOODS[good].tint)}
          data-front
        >
          <p className="font-display text-title-1 absolute start-5 top-5 max-w-1/2 text-balance">
            {question}
          </p>
          <div className={styles.stand}>
            <Image
              alt=""
              height={640}
              sizes="240px"
              src={goodImage(good)}
              width={640}
            />
          </div>
          <div className={styles.ledge}>
            <p>
              Turn it over
              <TurnOver aria-hidden />
            </p>
          </div>
        </div>
        <div className={cn(styles.face, styles.back)} data-back>
          <p aria-hidden className="text-label px-5 pt-5 opacity-70">
            {question}
          </p>
          <p
            className="text-body md:text-body-lg xl:text-title-2 px-5 pt-2 text-pretty tabular-nums xl:pt-3 xl:font-medium"
            id={id}
          >
            {answer}
          </p>
          <div aria-hidden className={styles.ledge}>
            <p>
              Turn it back
              <TurnBack />
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}
