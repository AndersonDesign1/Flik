import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

const DIGIT = /\d/u;
const DIGITS = "0123456789";

/**
 * A number whose digits roll to their new value. Only the ones that changed
 * move, and a new value can arrive at any time. Read out as plain text.
 */
export function Roll({
  className,
  value,
}: {
  className?: string;
  value: string;
}) {
  const signs = [...value];
  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className={styles.roll}>
        {signs.map((sign, index) => {
          // Counted from the end, so cents stay cents when a digit is added.
          const place = signs.length - index;
          return DIGIT.test(sign) ? (
            <span className={styles.digit} key={`d${place}`}>
              <span
                className={styles.reel}
                style={{ transform: `translateY(${Number(sign) * -10}%)` }}
              >
                {[...DIGITS].map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`s${place}${sign}`}>{sign}</span>
          );
        })}
      </span>
    </span>
  );
}
