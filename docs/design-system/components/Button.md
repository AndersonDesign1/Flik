# Button

The one action control for app, dashboard and storefront: `src/components/ui/button.tsx` (a `motion.button` with a 0.98 press scale).

**Consumer provides:** `variant`, `size`, the label as children (an icon goes first, 16px), `disabled` while a request runs, and `aria-label` on `size="icon"`.

**Variants:** `default` and `primary` are the same violet button.

| variant       | fill / text                                     | use                                                                   |
| ------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| `primary`     | `primary` / `primary-foreground`                | The one main action per view: Create product, Start selling, Pay now. |
| `secondary`   | `surface-2` / `foreground`                      | Second action next to a primary one.                                  |
| `outline`     | transparent, `border-strong` edge               | Neutral actions in toolbars and cards.                                |
| `ghost`       | transparent, `color-primary-violet-50` on hover | Row actions, cancel, icon buttons in dense UI.                        |
| `destructive` | `destructive` / `destructive-foreground`        | Delete, refund, remove. Always behind a confirm dialog.               |
| `link`        | `primary` text, underline on hover              | Inline navigation inside copy.                                        |

Sizes are exact from the code: `sm` 32px tall, 12px text, `radius-md`; `default` 36px, 14px, `radius`; `lg` 44px, 16px; `icon` 36 × 36.

**Do:** one `primary` per screen region. Use `lg` only on marketing and checkout.
**Don't:** hard-code `bg-gray-900` or gradients; don't put a `secondary`-magenta fill behind white text.
