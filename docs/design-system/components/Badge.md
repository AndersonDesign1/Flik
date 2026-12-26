# Badge

Small status and category label: `src/components/ui/badge.tsx` (pill, 12px/600, `px-2.5 py-0.5`).

**Consumer provides:** `variant` and a short label (1–2 words). For a status, add the leading dot so colour is never the only signal.

**Variants:** `default` (ink pill: New), `secondary` (Draft, neutral facts), `outline` (product type), `brand` (violet tint: New), `accent` (teal tint for positive trends), and the status set `success` (Paid, Active), `warning` (Pending payout), `destructive` (Refunded, Failed), `info` (Processing). Each status badge is `<status>` text on `<status>-subtle` and passes 4.5:1 in both themes.

**Don't:** use badges as buttons, or more than two in one table cell.
