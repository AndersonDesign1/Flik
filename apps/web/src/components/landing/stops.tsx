import screen from "./screen.module.css";

/**
 * The places to rest inside a tall track, one to a step. A push of the scroll
 * never goes past the next one. The track says how far apart they are, in
 * `--step`.
 */
export function Stops({ steps }: { steps: number }) {
  return Array.from({ length: steps }, (_, index) => (
    <span
      aria-hidden
      className={screen.stop}
      data-stop
      // biome-ignore lint/suspicious/noArrayIndexKey: they never move
      key={index}
      style={{ "--at": index + 1 } as React.CSSProperties}
    />
  ));
}
