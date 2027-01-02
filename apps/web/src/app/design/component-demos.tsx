"use client";

import {
  ArrowRightIcon as ArrowRight,
  CaretDownIcon as CaretDown,
  CheckCircleIcon as CheckCircle,
  CopyIcon as Copy,
  DotsThreeIcon as DotsThree,
  PackageIcon,
  PencilSimpleIcon as Pencil,
  PlusIcon as Plus,
  TrashIcon as Trash,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { goodImage } from "@/components/landing/goods";
import {
  SAMPLE_ACTION,
  SAMPLE_LINE,
  SAMPLE_PRODUCTS,
} from "@/components/landing/store-front";
import { MetricCard } from "@/components/shared/metric-card";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import type { TimeframeOption } from "@/components/shared/timeframe-selector";
import { TimeframeSelector } from "@/components/shared/timeframe-selector";
import { ProductBox } from "@/components/storefront/product-box";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { PasswordInput } from "@/components/ui/password-input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TrendChip } from "@/components/ui/trend-chip";
import type { ColorScheme } from "@/hooks/use-color-scheme";
import type { ComponentSlug } from "@/lib/design-catalog";
import type { StoreLayoutName } from "@/lib/store-theme/theme";
import { STORE_LAYOUT_INFO, STORE_LAYOUTS } from "@/lib/store-theme/theme";

// One live demo per catalog entry. The record's type makes a new catalog
// entry fail to compile until it has a demo here.

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

function Stack({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4">{children}</div>;
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="text-body-sm text-muted-foreground max-w-md text-pretty">
      {children}
    </p>
  );
}

const ORDERS = [
  { id: "FLK-2041", product: "Weekly planner", customer: "Ada O.", amount: 29 },
  {
    id: "FLK-2040",
    product: "Photo presets",
    customer: "Kemi A.",
    amount: 19,
  },
  {
    id: "FLK-2039",
    product: "Course: design basics",
    customer: "Tobi M.",
    amount: 79,
  },
];

const LONG_LIST = Array.from({ length: 12 }, (_, i) => ({
  id: `FLK-${2041 - i}`,
  amount: 19 + i * 5,
}));

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function ButtonDemo() {
  return (
    <Stack>
      <Row>
        <Button>
          <AnimatedIcon icon={Plus} movement="turn" />
          New product
        </Button>
        <Button variant="brand">Pay {"$"}23.20</Button>
        <Button variant="secondary">Save draft</Button>
        <Button variant="outline">Preview store</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete product</Button>
        <Button variant="link">View all orders</Button>
      </Row>
      <Row>
        <Button size="sm">Small</Button>
        <Button>Default</Button>
        <Button size="lg">Start selling</Button>
        <Button aria-label="Add product" size="icon" variant="outline">
          <Plus />
        </Button>
        <Button disabled>Disabled</Button>
        <Button aria-busy="true">
          <Spinner />
          Publishing
        </Button>
      </Row>
    </Stack>
  );
}

function DropdownDemo() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          Actions
          <AnimatedIcon icon={CaretDown} movement="flip" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem>
          <Pencil />
          Edit product
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Copy />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash />
          Delete product
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PaginationDemo() {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#components" />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#components">1</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#components" isActive>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#components">3</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#components" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function BadgeDemo() {
  return (
    <Row>
      <Badge>New</Badge>
      <Badge variant="secondary">Draft</Badge>
      <Badge variant="outline">Digital</Badge>
      <Badge variant="brand">New</Badge>
      <Badge variant="success">Paid</Badge>
      <Badge variant="warning">Pending payout</Badge>
      <Badge variant="destructive">Refunded</Badge>
      <Badge variant="info">Processing</Badge>
    </Row>
  );
}

function TrendChipDemo() {
  return (
    <div className="flex flex-col gap-2">
      <TrendChip
        comparison="vs previous 30 days"
        trend={{ label: "12.4%", up: true }}
      />
      <TrendChip
        comparison="vs previous 30 days"
        trend={{ label: "3.1%", up: false }}
      />
      <TrendChip
        comparison="refunds, vs previous 30 days"
        downIsGood
        trend={{ label: "0.4%", up: false }}
      />
      <TrendChip comparison="vs previous 30 days" />
    </div>
  );
}

function EmptyStateDemo() {
  return (
    <EmptyState
      action={<Button size="sm">Add a product</Button>}
      description="Your products show up here once you add the first one."
      icon={PackageIcon}
      title="No products yet"
    />
  );
}

function IconTileDemo() {
  return (
    <Row>
      <ProductKindTile category="ebooks" />
      <ProductKindTile category="courses" />
      <ProductKindTile category="templates" />
      <ProductKindTile category="design" />
      <ProductKindTile category="other" />
      <ProductKindTile category="courses" size="md" />
    </Row>
  );
}

const PERIODS = [
  { label: "7d", value: "7" },
  { label: "14d", value: "14" },
  { label: "30d", value: "30" },
];

function SegmentedControlDemo() {
  const [value, setValue] = useState("30");
  return (
    <Row>
      <SegmentedControl
        label="Period"
        onChange={setValue}
        options={PERIODS}
        value={value}
      />
      <SegmentedControl
        disabled
        label="Period, while loading"
        onChange={setValue}
        options={PERIODS}
        value={value}
      />
    </Row>
  );
}

function ThemeSwitchDemo() {
  const [value, setValue] = useState<ColorScheme>("system");
  return (
    <Stack>
      <ThemeSwitch onChange={setValue} value={value} />
      <Note>
        This copy only shows the control. The switch at the top of this page
        changes the page.
      </Note>
    </Stack>
  );
}

function KbdDemo() {
  return (
    <Row>
      <Kbd>⌘K</Kbd>
      <Kbd>Ctrl K</Kbd>
      <span className="text-body-sm text-muted-foreground">
        Press <Kbd>Esc</Kbd> to close
      </span>
    </Row>
  );
}

function SpinnerDemo() {
  return (
    <Row>
      <Spinner />
      <span className="text-body-sm text-muted-foreground inline-flex items-center gap-2">
        <Spinner className="size-3" />
        Saving
      </span>
      <Button aria-busy="true" disabled variant="outline">
        <Spinner />
        Uploading cover
      </Button>
    </Row>
  );
}

function CalloutDemo() {
  return (
    <Stack>
      <Callout role="note" tone="danger">
        We couldn’t save your product. Check your connection and try again.
      </Callout>
      <Callout tone="warning">
        We couldn’t refresh from Bachs, so these numbers may be out of date.
      </Callout>
      <Callout tone="info">
        Payouts reach your bank in two working days.
      </Callout>
      <Callout tone="success">
        <CheckCircle aria-hidden className="size-4 shrink-0" />
        Your store is live.
      </Callout>
      <Callout size="lg" tone="brand">
        <p className="flex-1 basis-56 text-pretty">
          You’re in the demo. Everything here is made up.
        </p>
        <Button size="sm" variant="outline">
          Leave demo
        </Button>
      </Callout>
    </Stack>
  );
}

function ProgressDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-body-sm">2 of 4 steps done</span>
        <Progress max={4} size="md" value={2} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-body-sm">Weekly planner · 62% of sales</span>
        <Progress tone="chart" value={62} />
      </div>
      <div className="flex flex-col gap-2">
        <Progress label="Cover upload" value={40} />
        <Note>
          Nothing beside this bar says what it measures, so it carries its own
          label for screen readers.
        </Note>
      </div>
    </div>
  );
}

function StatusBadgeDemo() {
  return (
    <Row>
      <StatusBadge status="completed" type="order" />
      <StatusBadge status="pending" type="order" />
      <StatusBadge status="refunded" type="order" />
      <StatusBadge status="active" type="product" />
      <StatusBadge status="draft" type="product" />
      <StatusBadge status="archived" type="product" />
    </Row>
  );
}

function SkeletonDemo() {
  return (
    <div className="flex w-72 items-center gap-4">
      <Skeleton className="size-10" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

function ToastDemo() {
  return (
    <Row>
      <Button
        onClick={() => toast.success("Payout sent to your bank")}
        variant="outline"
      >
        Success
      </Button>
      <Button
        onClick={() =>
          toast.error(
            "We couldn’t save your product. Check your connection and try again."
          )
        }
        variant="outline"
      >
        Error
      </Button>
      <Button
        onClick={() =>
          toast("Product archived", {
            action: { label: "Undo", onClick: () => toast("Product restored") },
          })
        }
        variant="outline"
      >
        With undo
      </Button>
    </Row>
  );
}

function TooltipDemo() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button aria-label="Copy store link" size="icon" variant="outline">
          <Copy />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Copy store link</TooltipContent>
    </Tooltip>
  );
}

function InputDemo() {
  const priceError = "Price must be at least $1.00.";
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      <Field htmlFor="demo-name" label="Product name">
        <Input id="demo-name" placeholder="Weekly planner…" />
      </Field>
      <Field
        error={priceError}
        hint="What buyers pay, before any discount."
        htmlFor="demo-price"
        label="Price"
        live={false}
      >
        <Input
          aria-describedby={fieldDescribedBy("demo-price", {
            error: priceError,
            hint: true,
          })}
          aria-invalid
          defaultValue="0.50"
          id="demo-price"
          inputMode="decimal"
        />
      </Field>
      <Field htmlFor="demo-email" label="Email">
        <Input id="demo-email" placeholder="ada@example.com…" type="email" />
      </Field>
      <Field htmlFor="demo-slug" label="Store link">
        <Input defaultValue="flik.store/ada-presets" disabled id="demo-slug" />
      </Field>
    </div>
  );
}

function FieldDemo() {
  const error = "Add a name so buyers know what they get.";
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      <Field
        hint="Shown on your store and in receipts."
        htmlFor="demo-field-name"
        label="Product name"
      >
        <Input
          aria-describedby={fieldDescribedBy("demo-field-name", { hint: true })}
          id="demo-field-name"
          placeholder="Weekly planner…"
        />
      </Field>
      <Field
        error={error}
        hint="Shown on your store and in receipts."
        htmlFor="demo-field-empty"
        label="Product name"
        live={false}
      >
        <Input
          aria-describedby={fieldDescribedBy("demo-field-empty", {
            error,
            hint: true,
          })}
          aria-invalid
          id="demo-field-empty"
        />
      </Field>
    </div>
  );
}

function PasswordDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Label htmlFor="demo-password">Password</Label>
      <PasswordInput autoComplete="new-password" id="demo-password" />
    </div>
  );
}

function TextareaDemo() {
  const error = "Keep it under 2,000 characters.";
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      <Field htmlFor="demo-description" label="Description">
        <Textarea
          id="demo-description"
          placeholder="A 12-page planner for the year ahead…"
        />
      </Field>
      <Field
        error={error}
        htmlFor="demo-description-long"
        label="Description"
        live={false}
      >
        <Textarea
          aria-describedby={fieldDescribedBy("demo-description-long", {
            error,
          })}
          aria-invalid
          defaultValue="A planner for every week of the year, with goals, habits, notes and a review page each month…"
          id="demo-description-long"
        />
      </Field>
      <Field htmlFor="demo-description-off" label="Description">
        <Textarea
          defaultValue="Locked while the product is under review."
          disabled
          id="demo-description-off"
        />
      </Field>
    </div>
  );
}

function LabelDemo() {
  return (
    <div className="flex items-center gap-2">
      <Checkbox defaultChecked id="demo-label-check" />
      <Label htmlFor="demo-label-check">Email me after each sale</Label>
    </div>
  );
}

function SelectDemo() {
  const error = "Pick a category so buyers can find it.";
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-3">
      <Field htmlFor="demo-sort" label="Sort by">
        <Select defaultValue="newest">
          <SelectTrigger className="w-full" id="demo-sort">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="price-asc">Price, low to high</SelectItem>
            <SelectItem value="best">Best selling</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field
        error={error}
        htmlFor="demo-category"
        label="Category"
        live={false}
      >
        <Select>
          <SelectTrigger
            aria-describedby={fieldDescribedBy("demo-category", { error })}
            aria-invalid
            className="w-full"
            id="demo-category"
          >
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="templates">Templates</SelectItem>
            <SelectItem value="courses">Courses</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field htmlFor="demo-currency" label="Currency">
        <Select defaultValue="usd" disabled>
          <SelectTrigger className="w-full" id="demo-currency">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="usd">US dollar</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

function CheckboxDemo() {
  return (
    <Row>
      <div className="flex items-center gap-2">
        <Checkbox id="demo-check-off" />
        <Label htmlFor="demo-check-off">Off</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox defaultChecked id="demo-check-on" />
        <Label htmlFor="demo-check-on">On</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox checked="indeterminate" id="demo-check-some" />
        <Label htmlFor="demo-check-some">Some</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox disabled id="demo-check-disabled" />
        <Label htmlFor="demo-check-disabled">Disabled</Label>
      </div>
    </Row>
  );
}

function OtpDemo() {
  return (
    <InputOTP aria-label="Verification code" maxLength={6}>
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={3} />
        <InputOTPSlot index={4} />
        <InputOTPSlot index={5} />
      </InputOTPGroup>
    </InputOTP>
  );
}

function CardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Payout schedule</CardTitle>
        <CardDescription>Every Friday to your bank.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-metric tabular-nums">{money.format(1240.5)}</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline">Change schedule</Button>
      </CardFooter>
    </Card>
  );
}

function AccordionDemo() {
  return (
    <Accordion className="w-full max-w-md" collapsible type="single">
      <AccordionItem value="fees">
        <AccordionTrigger>What does Flik charge?</AccordionTrigger>
        <AccordionContent>
          10% + {"$"}0.50 per sale. No monthly fee.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="payouts">
        <AccordionTrigger>When do I get paid?</AccordionTrigger>
        <AccordionContent>In 3 to 5 business days.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function SeparatorDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="text-body-sm">Subtotal and fees</p>
      <Separator />
      <div className="flex h-5 items-center gap-3">
        <span className="text-body-sm">Orders</span>
        <Separator orientation="vertical" />
        <span className="text-body-sm">Payouts</span>
      </div>
    </div>
  );
}

function ScrollAreaDemo() {
  return (
    <div className="border-border w-64 overflow-hidden rounded-lg border">
      <ScrollArea className="h-40 w-64">
        <ul className="flex flex-col">
          {LONG_LIST.map((order) => (
            <li
              className="border-border text-body-sm flex justify-between border-b px-4 py-2 last:border-b-0"
              key={order.id}
            >
              <span className="font-mono">{order.id}</span>
              <span className="tabular-nums">{money.format(order.amount)}</span>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
}

function AvatarDemo() {
  return (
    <Row>
      <Avatar>
        <AvatarFallback>AO</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>KA</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>TM</AvatarFallback>
      </Avatar>
    </Row>
  );
}

function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Rename product</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename product</DialogTitle>
          <DialogDescription>
            Customers see the new name at once. Old links keep working.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="demo-rename">Name</Label>
          <Input defaultValue="Weekly planner" id="demo-rename" />
        </div>
        <DialogFooter>
          <Button>Rename product</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AlertDialogDemo() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete product</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “Weekly planner”?</AlertDialogTitle>
          <AlertDialogDescription>
            It leaves your store now. Its 12 orders stay in your records.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep product</AlertDialogCancel>
          <AlertDialogAction>Delete product</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SheetDemo() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Open order</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Order FLK-2041</SheetTitle>
          <SheetDescription>Weekly planner, paid today.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  );
}

function TableDemo() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Product</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>
            <span className="block text-end">Amount</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ORDERS.map((order) => (
          <TableRow key={order.id}>
            <TableCell>
              <span className="font-mono">{order.id}</span>
            </TableCell>
            <TableCell>{order.product}</TableCell>
            <TableCell>{order.customer}</TableCell>
            <TableCell>
              <span className="block text-end tabular-nums">
                {money.format(order.amount)}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function MetricCardDemo() {
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      <MetricCard
        change="+12.4% vs last month"
        changeType="positive"
        title="Total revenue"
        value={money.format(12_480)}
      />
      <MetricCard
        change="-3.1% vs last month"
        changeType="negative"
        title="Refunds"
        value={money.format(240)}
      />
    </div>
  );
}

function TimeframeDemo() {
  const [range, setRange] = useState<TimeframeOption>("30d");
  return <TimeframeSelector onChange={setRange} value={range} />;
}

function SidebarDemo() {
  return (
    <Stack>
      <Note>
        The sidebar needs the dashboard shell around it, so it shows in place.
      </Note>
      <Button asChild variant="outline">
        <Link href="/sell">
          Open the dashboard
          <AnimatedIcon icon={ArrowRight} movement="nudge" />
        </Link>
      </Button>
    </Stack>
  );
}

function SplitViewDemo() {
  return (
    <Note>
      Used by the products and orders pages. It animates width today, so it
      waits for a rewrite on transforms before more reuse.
    </Note>
  );
}

function AnimatedIconDemo() {
  return (
    <Row>
      <Button variant="outline">
        <AnimatedIcon icon={Plus} movement="turn" />
        New product
      </Button>
      <Button aria-label="More actions" size="icon" variant="ghost">
        <AnimatedIcon icon={DotsThree} movement="lift" />
      </Button>
      <Note>All seven movements are in the Icons section.</Note>
    </Row>
  );
}

function BackgroundGridDemo() {
  return (
    <Note>
      It fills the window behind the storefront, so it can’t sit in a card. See
      any store page.
    </Note>
  );
}

function StoreThemeDemo() {
  return (
    <StoreThemeProvider
      className="bg-store-bg text-store-fg font-store-body rounded-store-card flex items-center gap-4 p-5"
      scope="design-demo"
      theme={{ accent: "#e4572e", base: "warm", fonts: "editorial" }}
    >
      <span className="font-store-display text-title-2">Ada’s presets</span>
      <Button variant="store">Buy now</Button>
      <Badge variant="store">New</Badge>
    </StoreThemeProvider>
  );
}

function ProductBoxDemo() {
  return (
    <div className="grid w-full max-w-lg grid-cols-3 gap-4 pb-4">
      <ProductBox
        category="design"
        coverUrl={goodImage("can")}
        name="Golden hour"
      />
      <ProductBox category="templates" name="Brand starter kit" />
      <ProductBox category="courses" name="Pricing your work" />
    </div>
  );
}

function SliderDemo() {
  const [dollars, setDollars] = useState(29);
  return (
    <div className="w-full max-w-xs">
      <Slider
        label="Your price"
        max={200}
        min={5}
        onChange={setDollars}
        text={`$${dollars}`}
        value={dollars}
      />
    </div>
  );
}

function StoreLayoutDemo() {
  const [layout, setLayout] = useState<StoreLayoutName>("shelf");
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <SegmentedControl<StoreLayoutName>
        label="Layout"
        onChange={setLayout}
        options={STORE_LAYOUTS.map((value) => ({
          label: STORE_LAYOUT_INFO[value].label,
          value,
        }))}
        value={layout}
      />
      <StoreThemeProvider
        className="bg-store-bg text-store-fg h-96 w-full overflow-hidden rounded-xl"
        scope="design-layout"
        theme={{ layout }}
      >
        <StoreLayout
          action={SAMPLE_ACTION}
          layout={layout}
          line={SAMPLE_LINE}
          name="Ada’s shelf"
          products={SAMPLE_PRODUCTS}
        />
      </StoreThemeProvider>
    </div>
  );
}

export const COMPONENT_DEMOS: Record<ComponentSlug, () => ReactNode> = {
  button: ButtonDemo,
  "dropdown-menu": DropdownDemo,
  pagination: PaginationDemo,
  badge: BadgeDemo,
  "status-badge": StatusBadgeDemo,
  "trend-chip": TrendChipDemo,
  "empty-state": EmptyStateDemo,
  "icon-tile": IconTileDemo,
  "segmented-control": SegmentedControlDemo,
  "theme-switch": ThemeSwitchDemo,
  kbd: KbdDemo,
  spinner: SpinnerDemo,
  callout: CalloutDemo,
  progress: ProgressDemo,
  field: FieldDemo,
  skeleton: SkeletonDemo,
  toast: ToastDemo,
  tooltip: TooltipDemo,
  input: InputDemo,
  "password-input": PasswordDemo,
  textarea: TextareaDemo,
  label: LabelDemo,
  select: SelectDemo,
  checkbox: CheckboxDemo,
  "input-otp": OtpDemo,
  card: CardDemo,
  accordion: AccordionDemo,
  separator: SeparatorDemo,
  "scroll-area": ScrollAreaDemo,
  avatar: AvatarDemo,
  dialog: DialogDemo,
  "alert-dialog": AlertDialogDemo,
  sheet: SheetDemo,
  table: TableDemo,
  "metric-card": MetricCardDemo,
  "timeframe-selector": TimeframeDemo,
  sidebar: SidebarDemo,
  "split-view": SplitViewDemo,
  "animated-icon": AnimatedIconDemo,
  "background-grid": BackgroundGridDemo,
  "store-theme-provider": StoreThemeDemo,
  "product-box": ProductBoxDemo,
  slider: SliderDemo,
  "store-layout": StoreLayoutDemo,
};
