// The component catalog. The /design page renders one demo per entry and
// the flik-design skill lists the same entries, so a component added here
// shows up in both (design-catalog.test.ts checks they agree).

export const CATALOG_GROUPS = [
  "Actions",
  "Status",
  "Forms",
  "Overlays",
  "Containers",
  "Data",
  "Dashboard",
  "Motion",
  "Store",
] as const;
export type CatalogGroup = (typeof CATALOG_GROUPS)[number];

/**
 * stable: on the v4 system, reuse it as it is.
 * new: added with the store theme, settle it with the first real use.
 * review: works, but has older tokens or motion to fix before more reuse.
 */
export type CatalogStatus = "stable" | "new" | "review";

export interface CatalogEntry {
  description: string;
  group: CatalogGroup;
  name: string;
  slug: string;
  /** File under apps/web that exports it. */
  source: string;
  status: CatalogStatus;
}

export const COMPONENT_CATALOG = [
  {
    slug: "button",
    name: "Button",
    group: "Actions",
    status: "stable",
    source: "src/components/ui/button.tsx",
    description:
      "Ink `default` for the one main action, `brand` for Buy and Pay, `outline` and `ghost` for the rest. `store` variants follow a store theme.",
  },
  {
    slug: "dropdown-menu",
    name: "DropdownMenu",
    group: "Actions",
    status: "stable",
    source: "src/components/ui/dropdown-menu.tsx",
    description:
      "Row actions and account menus. Opens from its trigger; items are verbs.",
  },
  {
    slug: "pagination",
    name: "Pagination",
    group: "Actions",
    status: "stable",
    source: "src/components/ui/pagination.tsx",
    description: "Page links under long lists. The current page is outlined.",
  },
  {
    slug: "badge",
    name: "Badge",
    group: "Status",
    status: "stable",
    source: "src/components/ui/badge.tsx",
    description:
      "A pill of words only. Colour says the state, the word says it again. Never a dot.",
  },
  {
    slug: "status-badge",
    name: "StatusBadge",
    group: "Status",
    status: "stable",
    source: "src/components/shared/status-badge.tsx",
    description:
      "Order, product and customer states with fixed words and colours.",
  },
  {
    slug: "trend-chip",
    name: "TrendChip",
    group: "Status",
    status: "stable",
    source: "src/components/ui/trend-chip.tsx",
    description:
      "How a number moved, to one decimal, with the period it compares against.",
  },
  {
    slug: "empty-state",
    name: "EmptyState",
    group: "Status",
    status: "stable",
    source: "src/components/ui/empty-state.tsx",
    description:
      "Stands in for an empty table or page: a tile, a plain title, one line and one action.",
  },
  {
    slug: "icon-tile",
    name: "IconTile",
    group: "Status",
    status: "stable",
    source: "src/components/ui/icon-tile.tsx",
    description:
      "A soft square of colour per product kind, so rows scan by kind. Never for state.",
  },
  {
    slug: "segmented-control",
    name: "SegmentedControl",
    group: "Actions",
    status: "stable",
    source: "src/components/ui/segmented-control.tsx",
    description:
      "A muted track with a card pill that slides to the chosen period. Five options at most.",
  },
  {
    slug: "theme-switch",
    name: "ThemeSwitch",
    group: "Actions",
    status: "new",
    source: "src/components/ui/theme-switch.tsx",
    description:
      "System, Light or Dark, with `useColorScheme`. System comes first and is the default: it follows the device live. A pick of Light or Dark is kept.",
  },
  {
    slug: "kbd",
    name: "Kbd",
    group: "Actions",
    status: "new",
    source: "src/components/ui/kbd.tsx",
    description:
      "A key or shortcut on a quiet key cap, like ⌘K on the search button.",
  },
  {
    slug: "skeleton",
    name: "Skeleton",
    group: "Status",
    status: "review",
    source: "src/components/ui/skeleton.tsx",
    description:
      "The final layout with the data removed. Still pulses; v4 asks for a slow sheen.",
  },
  {
    slug: "spinner",
    name: "Spinner",
    group: "Status",
    status: "new",
    source: "src/components/ui/spinner.tsx",
    description:
      "Work in progress inside a control, as a button saves. Say what is happening in words beside it; use Skeleton for content that is still loading.",
  },
  {
    slug: "callout",
    name: "Callout",
    group: "Status",
    status: "new",
    source: "src/components/ui/callout.tsx",
    description:
      "A sentence or two in the flow of a page: a save that failed, numbers that may be old, the demo notice. `danger` is read out as an alert.",
  },
  {
    slug: "progress",
    name: "Progress",
    group: "Status",
    status: "new",
    source: "src/components/ui/progress.tsx",
    description:
      "A thin bar for a share of a whole. `brand` for steps toward a goal, `chart` for a share beside a chart.",
  },
  {
    slug: "toast",
    name: "Toaster",
    group: "Status",
    status: "stable",
    source: "src/components/ui/sonner.tsx",
    description:
      "Sonner toasts on the popover ground. One message per event; undo beats confirm.",
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    group: "Status",
    status: "stable",
    source: "src/components/ui/tooltip.tsx",
    description:
      "Names an icon button. The first waits 500ms; neighbours open at once.",
  },
  {
    slug: "input",
    name: "Input",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/input.tsx",
    description:
      "Text, email and price fields. Errors show after you leave the field.",
  },
  {
    slug: "password-input",
    name: "PasswordInput",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/password-input.tsx",
    description: "A password field with a show and hide button.",
  },
  {
    slug: "textarea",
    name: "Textarea",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/textarea.tsx",
    description: "Grows with its content. For descriptions and notes.",
  },
  {
    slug: "label",
    name: "Label",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/label.tsx",
    description: "Names a field. Every field has one, visible or not.",
  },
  {
    slug: "field",
    name: "Field",
    group: "Forms",
    status: "new",
    source: "src/components/ui/field.tsx",
    description:
      "A label, its control, a hint and an error. The error says how to fix it and the hint stays. Use `fieldDescribedBy` to tie both to the control.",
  },
  {
    slug: "select",
    name: "Select",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/select.tsx",
    description:
      "One choice from a short list. Shows the label, not the value.",
  },
  {
    slug: "slider",
    name: "Slider",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/slider.tsx",
    description:
      "A number by feel, with its value written above. For trying things out, not for exact amounts.",
  },
  {
    slug: "checkbox",
    name: "Checkbox",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/checkbox.tsx",
    description: "Checked, unchecked and partly checked. Brand violet when on.",
  },
  {
    slug: "input-otp",
    name: "InputOTP",
    group: "Forms",
    status: "stable",
    source: "src/components/ui/input-otp.tsx",
    description: "One real input under six slots, so paste and autofill work.",
  },
  {
    slug: "card",
    name: "Card",
    group: "Containers",
    status: "stable",
    source: "src/components/ui/card.tsx",
    description:
      "A hairline frame with no shadow. Frames charts, tables and settings.",
  },
  {
    slug: "accordion",
    name: "Accordion",
    group: "Containers",
    status: "stable",
    source: "src/components/ui/accordion.tsx",
    description:
      "Questions and answers. The caret flips; the panel never bounces.",
  },
  {
    slug: "separator",
    name: "Separator",
    group: "Containers",
    status: "stable",
    source: "src/components/ui/separator.tsx",
    description: "Only between two things. Never as decoration.",
  },
  {
    slug: "scroll-area",
    name: "ScrollArea",
    group: "Containers",
    status: "stable",
    source: "src/components/ui/scroll-area.tsx",
    description: "A scrolling region with a quiet bar, for menus and panels.",
  },
  {
    slug: "avatar",
    name: "Avatar",
    group: "Containers",
    status: "stable",
    source: "src/components/ui/avatar.tsx",
    description: "A photo with initials as the fallback.",
  },
  {
    slug: "dialog",
    name: "Dialog",
    group: "Overlays",
    status: "stable",
    source: "src/components/ui/dialog.tsx",
    description:
      "A focused task over the page. Its title names it; its button repeats the verb.",
  },
  {
    slug: "alert-dialog",
    name: "AlertDialog",
    group: "Overlays",
    status: "stable",
    source: "src/components/ui/alert-dialog.tsx",
    description:
      "Only for what can’t be undone. Says what is lost and how much.",
  },
  {
    slug: "sheet",
    name: "Sheet",
    group: "Overlays",
    status: "stable",
    source: "src/components/ui/sheet.tsx",
    description: "A side panel for details and the mobile menu.",
  },
  {
    slug: "table",
    name: "Table",
    group: "Data",
    status: "stable",
    source: "src/components/ui/table.tsx",
    description:
      "Mono column heads, right-aligned tabular money, quiet row hover.",
  },
  {
    slug: "metric-card",
    name: "MetricCard",
    group: "Dashboard",
    status: "review",
    source: "src/components/shared/metric-card.tsx",
    description:
      "One KPI with its change. Still on older violet names; move to v4 tokens.",
  },
  {
    slug: "timeframe-selector",
    name: "TimeframeSelector",
    group: "Dashboard",
    status: "stable",
    source: "src/components/shared/timeframe-selector.tsx",
    description: "The segmented range control above charts.",
  },
  {
    slug: "sidebar",
    name: "Sidebar",
    group: "Dashboard",
    status: "stable",
    source: "src/components/ui/sidebar.tsx",
    description:
      "The dashboard shell’s navigation on its violet frame. The active item is filled with the violet of the shelf.",
  },
  {
    slug: "split-view",
    name: "SplitView",
    group: "Dashboard",
    status: "review",
    source: "src/components/ui/split-view.tsx",
    description:
      "A list with a detail panel. Animates width today; move it to transforms.",
  },
  {
    slug: "animated-icon",
    name: "AnimatedIcon",
    group: "Motion",
    status: "stable",
    source: "src/components/ui/animated-icon.tsx",
    description:
      "Seven movements, played once when the whole control is hovered or focused.",
  },
  {
    slug: "background-grid",
    name: "BackgroundGrid",
    group: "Motion",
    status: "stable",
    source: "src/components/ui/background-grid.tsx",
    description:
      "The dotted working surface behind builders, previews and empty states.",
  },
  {
    slug: "store-theme-provider",
    name: "StoreThemeProvider",
    group: "Store",
    status: "new",
    source: "src/components/storefront/store-theme-provider.tsx",
    description:
      "Scopes a creator’s colours, fonts and corners to their store. Flik’s tokens stay put.",
  },
  {
    slug: "product-box",
    name: "ProductBox",
    group: "Store",
    status: "new",
    source: "src/components/storefront/product-box.tsx",
    description:
      "A product as a box on a shelf, with its cover or its name on the front. It fills the width it’s given; write the name next to it too.",
  },
  {
    slug: "store-layout",
    name: "StoreLayout",
    group: "Store",
    status: "new",
    source: "src/components/storefront/store-layout.tsx",
    description:
      "A store’s front page as Shelf, Magazine, Tabletop or Index. Use it inside StoreThemeProvider; it fits the width it’s given.",
  },
] as const satisfies readonly CatalogEntry[];

export type ComponentSlug = (typeof COMPONENT_CATALOG)[number]["slug"];

/** Files in src/components/ui that are helpers, not components. */
export const CATALOG_SKIPPED_UI_FILES = ["slot.tsx"] as const;

export const CATALOG_INDEX_START = "<!-- catalog:start -->";
export const CATALOG_INDEX_END = "<!-- catalog:end -->";

/** The component index as the skill file writes it. */
export function catalogIndexMarkdown(): string {
  const lines = [
    "| Component | Group | Status | Source | Use |",
    "| --- | --- | --- | --- | --- |",
    ...COMPONENT_CATALOG.map(
      (entry) =>
        `| ${entry.name} | ${entry.group} | ${entry.status} | \`apps/web/${entry.source}\` | ${entry.description} |`
    ),
  ];
  return lines.join("\n");
}
