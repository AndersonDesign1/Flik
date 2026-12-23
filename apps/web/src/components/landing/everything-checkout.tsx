"use client";

import {
  CheckIcon as Check,
  CreditCardIcon as CreditCard,
  DownloadSimpleIcon as DownloadSimple,
  EnvelopeSimpleIcon as EnvelopeSimple,
  FileZipIcon as FileZip,
} from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState } from "react";
import { Compartment, Standing } from "@/components/landing/everything-parts";
import { Roll } from "@/components/landing/everything-roll";
import { useTurn } from "@/components/landing/everything-turn";
import { GOODS } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

/** Sample prices and rates, in cents. The checkout says so. */
const PLACES = {
  US: { currency: "USD", price: 1200, rate: 0.075, tax: "Sales tax, 7.5%" },
  DE: { currency: "EUR", price: 1100, rate: 0.19, tax: "VAT, 19%" },
  UK: { currency: "GBP", price: 950, rate: 0.2, tax: "VAT, 20%" },
} as const;

type Place = keyof typeof PLACES;

const CHOICES: { label: string; value: Place }[] = [
  { label: "US", value: "US" },
  { label: "Germany", value: "DE" },
  { label: "UK", value: "UK" },
];

function bill(place: Place) {
  const { currency, price, rate, tax } = PLACES[place];
  const money = new Intl.NumberFormat("en-US", { currency, style: "currency" });
  const due = Math.round(price * rate);
  return {
    due: money.format(due / 100),
    price: money.format(price / 100),
    tax,
    total: money.format((price + due) / 100),
  };
}

/** How long the sample payment takes, in ms. */
const PAYING = 900;

export function Checkout() {
  const scope = useRef<HTMLElement>(null);
  const pay = useRef<HTMLButtonElement>(null);
  const file = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const moved = useRef(false);
  const [place, setPlace] = useState<Place>("US");
  const [step, setStep] = useState<"ready" | "paying" | "paid">("ready");
  const [saved, setSaved] = useState(false);
  const [say, setSay] = useState("");
  const { due, price, tax, total } = bill(place);
  const paid = step === "paid";

  // It arrives set to Germany, and turns to the US as you get to it.
  const take = useTurn(scope, {
    before: () => setPlace("DE"),
    play: () => setPlace("US"),
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  // The pressed button is covered now, so its focus goes to what replaced it.
  useEffect(() => {
    if (moved.current) {
      moved.current = false;
      const next = step === "paid" ? file : pay;
      next.current?.focus({ preventScroll: true });
    }
  }, [step]);

  const reset = () => {
    clearTimeout(timer.current);
    setStep("ready");
    setSaved(false);
  };

  const go = (next: Place) => {
    take();
    reset();
    setPlace(next);
    const to = bill(next);
    setSay(`${to.tax}: ${to.due}. Total ${to.total}.`);
  };

  const buy = () => {
    take();
    if (step !== "ready") {
      return;
    }
    setStep("paying");
    timer.current = setTimeout(
      () => {
        moved.current = document.activeElement === pay.current;
        setStep("paid");
        setSay("Paid. The file is ready to download.");
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : PAYING
    );
  };

  const again = () => {
    moved.current = true;
    reset();
    setSay("");
  };

  return (
    <Compartment
      area="checkout"
      className="bg-tint-peach"
      label={
        <span className="flex w-36 justify-between">
          Golden hour <b className="font-semibold tabular-nums">$12</b>
        </span>
      }
      ref={scope}
    >
      <div className={cn(styles.words, styles.leadWords)}>
        <h3 className="font-display text-display-md lg:text-display-lg text-balance">
          One page, and it’s&nbsp;paid
        </h3>
        <p className="text-body mt-2 max-w-72">
          Cards and phone wallets. Sales tax and currency follow the customer.
        </p>
      </div>
      <div className={styles.can}>
        <Standing id="can" sizes="(min-width: 1024px) 560px, 280px" />
      </div>
      <div
        className={cn(
          styles.pay,
          "bg-card text-card-foreground rounded-xl p-4 lg:p-5"
        )}
        data-step={step}
      >
        <div className="flex items-baseline justify-between gap-3">
          <p>
            <b className="text-title-2 block">{GOODS.can.name}</b>
            <span className="text-body-sm text-muted-foreground">
              {GOODS.can.kind}
            </span>
          </p>
          <Roll className="text-title-2" value={price} />
        </div>
        <SegmentedControl
          className="my-3 grid grid-cols-3"
          label="Where the customer is"
          onChange={go}
          options={CHOICES}
          value={place}
        />
        <dl>
          <div className="text-body-sm flex justify-between gap-3">
            <dt>{tax}</dt>
            <dd>
              <Roll value={due} />
            </dd>
          </div>
          <div className="text-title-2 mt-1 flex justify-between gap-3">
            <dt>Total</dt>
            <dd>
              <Roll value={total} />
            </dd>
          </div>
        </dl>
        <div className="relative">
          <div inert={paid}>
            <p className={cn(styles.field, "border-input text-body-sm mt-3")}>
              <EnvelopeSimple aria-hidden size={18} />
              customer@email.com
            </p>
            <p className={cn(styles.field, "border-input text-body-sm mt-2")}>
              <CreditCard aria-hidden size={18} />
              Card ending 4242
            </p>
            <Button
              className="relative mt-3 w-full overflow-hidden"
              onClick={buy}
              ref={pay}
              size="lg"
              variant="brand"
            >
              <span aria-hidden className={styles.fill} />
              <span className="relative flex items-center gap-1">
                {step === "ready" ? "Pay" : "Paying"}
                <Roll value={total} />
              </span>
            </Button>
            <p className="text-caption text-muted-foreground mt-2.5 text-center">
              Sample prices and tax rates. No one is charged.
            </p>
          </div>
          <div
            className={cn(
              styles.done,
              "bg-shelf text-shelf-foreground flex flex-col justify-between p-4 lg:px-5"
            )}
            inert={!paid}
          >
            <div>
              <p className="font-display text-title-1 flex items-center gap-2">
                <Check aria-hidden size={22} weight="bold" />
                Paid. Here’s the file
              </p>
              <p className="text-body-sm text-shelf-muted mt-1">
                Every order is checked for fraud first.
              </p>
            </div>
            <div className="dark grid gap-1">
              <Button
                aria-label={`Download ${GOODS.can.file}, sample`}
                className="w-full justify-start"
                onClick={() => {
                  setSaved(true);
                  setSay("Sample file downloaded.");
                }}
                ref={file}
                size="lg"
              >
                <FileZip aria-hidden />
                <span className="flex-1 text-start font-mono">
                  {GOODS.can.file}
                </span>
                {saved ? (
                  <Check aria-hidden weight="bold" />
                ) : (
                  <DownloadSimple aria-hidden />
                )}
              </Button>
              <Button className="h-11 w-full" onClick={again} variant="ghost">
                Sell it again
              </Button>
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" role="status">
        {say}
      </p>
    </Compartment>
  );
}
