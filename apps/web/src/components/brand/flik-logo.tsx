/**
 * Flik's logo: two cards, the front one flicked forward, like a sale leaving
 * the shelf. Geometry is the 64-unit grid from the brand canvas. Files for
 * use outside the app are in public/brand.
 */
import { useId } from "react";
import { cn } from "@/lib/utils";

/** Card shapes on the 64-unit grid. The small cut opens the gap and the turn. */
const GEO = {
  regular: { r: 6, rot: 12, gap: 6 },
  small: { r: 5, rot: 10, gap: 10 },
} as const;

/** Under this size the small cut keeps the two cards apart. */
const SMALL_AT = 24;

/** "Flik" in Bricolage Grotesque Bold, outlined, baseline at 0. */
const WORD_PATH =
  "M60.80942789465189 0.0V-660.0H204.83112734556198V0.0ZM129.9986368790269 -245.92986188083887V-364.28542363643646H496.6170131266117V-245.92986188083887ZM129.9986368790269 -537.7160063236952V-660.0H533.8077131137252V-537.7160063236952Z M582.9523141011596 0.0V-706.5228591188788H725.4740803986788V0.0Z M805.0475609153509 0.0V-525.1901274174452H948.9025733545423V0.0ZM876.8560006245971 -589.4758707731962Q834.7003393473594 -589.4758707731962 812.4453554527148 -607.2588826851234Q790.1903715580702 -625.0418945970504 790.1903715580702 -658.8702597586732Q790.1903715580702 -693.4058293254711 812.503732097978 -711.225770875888Q834.8170926378856 -729.0457124263048 876.8135745799248 -729.0457124263048Q919.7230235207039 -729.0457124263048 942.0032630012909 -711.057824999094Q964.2835024818778 -693.0699375718832 964.2835024818778 -658.8521246390596Q964.2835024818778 -625.5055398239117 941.9712754453842 -607.490705298554Q919.6590484088907 -589.4758707731962 876.8560006245971 -589.4758707731962Z M1028.9523141011596 0.0V-706.9990234375H1170.0454857200384V-319.7136608287692Q1203.7601754292846 -338.92781284451485 1231.9272199347615 -363.1897786408663Q1260.0942644402385 -387.4517444372177 1282.499314084649 -414.70188103988767Q1304.9043637290597 -441.9520176425576 1321.130658838898 -470.07115245610476Q1337.3569539487362 -498.1902872696519 1347.4758533388376 -525.3330078125H1512.2114955410361Q1499.4019659236073 -486.73787435144186 1476.3899928629398 -448.9522138349712Q1453.3780198022723 -411.1665533185005 1420.8065345548093 -378.5712963305414Q1388.2350493073463 -345.9760393425822 1345.723259344697 -321.60692923516035Q1303.2114693820477 -297.2378191277385 1251.8547014445066 -285.4757864847779V-272.618896484375Q1317.0209060013294 -282.975757420063 1359.5683361366391 -271.3091023787856Q1402.1157662719488 -259.6424473375082 1428.4609796628356 -233.26163882389665Q1454.8061930537224 -206.8808303102851 1470.3063034936786 -170.952440533787Q1485.8064139336348 -135.02405075728893 1496.568464010954 -96.30979992449284L1520.2829851433635 0.0H1363.8805106058717L1351.2135910838842 -64.28620256483555Q1340.8086257353425 -107.80998302996159 1326.879797089845 -141.41714913770556Q1312.9509684443474 -175.02431524544954 1286.8792158029974 -194.40530540794134Q1260.8074631616473 -213.78629557043314 1212.8547450527549 -213.85773576796055L1170.0454857200384 -213.92917596548796V0.0Z";

export type FlikTone = "brand" | "on-brand" | "on-ink" | "mono";

const TONES: Record<FlikTone, { back: string; front: string }> = {
  // Violet on light, white front card on dark.
  brand: { front: "fill-logo-front", back: "fill-logo-back" },
  // On the fixed violet tile (bg-logo-tile), in either theme.
  "on-brand": { front: "fill-logo-white", back: "fill-logo-back-on-brand" },
  // On ink, in either theme.
  "on-ink": { front: "fill-logo-white", back: "fill-logo-back" },
  // One colour, from the text colour.
  mono: { front: "fill-current", back: "fill-current" },
};

function Cards({
  maskId,
  small,
  tone,
}: {
  maskId: string;
  small: boolean;
  tone: FlikTone;
}) {
  const g = small ? GEO.small : GEO.regular;
  const front = {
    x: 26,
    y: 10,
    width: 24,
    height: 32,
    rx: g.r,
    transform: `rotate(${g.rot} 26 42)`,
  };
  return (
    <>
      <mask
        height="64"
        id={maskId}
        maskUnits="userSpaceOnUse"
        width="64"
        x="0"
        y="0"
      >
        <rect fill="#fff" height="64" width="64" />
        <rect {...front} fill="#000" stroke="#000" strokeWidth={g.gap} />
      </mask>
      <rect
        className={TONES[tone].back}
        height="32"
        mask={`url(#${maskId})`}
        rx={g.r}
        width="24"
        x="8"
        y="22"
      />
      <rect {...front} className={TONES[tone].front} />
    </>
  );
}

/** The mark alone, in a 64 box. Picks the small cut at 24px and under. */
export function FlikMark({
  className,
  label,
  size = 32,
  tone = "brand",
}: {
  className?: string;
  /** Name it when it stands alone; leave it out beside the word Flik. */
  label?: string;
  size?: number;
  tone?: FlikTone;
}) {
  const maskId = useId();
  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("shrink-0", className)}
      height={size}
      role={label ? "img" : undefined}
      viewBox="0 0 64 64"
      width={size}
    >
      <Cards maskId={maskId} small={size <= SMALL_AT} tone={tone} />
    </svg>
  );
}

/**
 * Mark and word together. The drawn mark is 1.3 times the height of the
 * capitals and the gap is half a card. `height` is the mark's drawn height.
 */
export function FlikLogo({
  className,
  height = 24,
  tone = "brand",
}: {
  className?: string;
  height?: number;
  tone?: FlikTone;
}) {
  const maskId = useId();
  const width = (height * 134.23) / 43.3;
  return (
    <svg
      aria-label="Flik"
      className={cn("shrink-0", className)}
      height={height}
      role="img"
      viewBox="0 0 134.23 43.3"
      width={width}
    >
      <g transform="translate(-8 -10.7)">
        <Cards maskId={maskId} small={height <= 16} tone={tone} />
      </g>
      <path
        className={
          tone === "on-brand" || tone === "on-ink"
            ? "fill-logo-white"
            : "fill-current"
        }
        d={WORD_PATH}
        transform="translate(57.522 38.304) scale(0.05047)"
      />
    </svg>
  );
}
