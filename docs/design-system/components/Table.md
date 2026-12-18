# Table

Data table for products, orders and customers: `src/components/ui/table.tsx`, driven by TanStack Table v9 in `components/dashboard/products/data-table.tsx`.

**Consumer provides:** the columns (`ColumnDef<DataTableFeatures, Row>[]`) and the rows. Filtering, sorting, selection, column visibility and pagination come from `dataTableFeatures`.

**Spec (exact):** header row 40px, cells 8px padding, 14px text, 1px `border` between rows, row hover `muted`. v2: header text in `muted-foreground` on `muted`, the table in a `radius-xl` frame, numbers right-aligned with tabular figures, slugs and IDs in `code`.

**Do:** put status in a Badge; keep one primary row action, the rest in a `ghost` icon-button menu.
**Don't:** centre-align numbers or wrap cells by default.
