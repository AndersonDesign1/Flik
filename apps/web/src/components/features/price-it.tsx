"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { feeOn, GOODS, goodImage } from "@/components/landing/goods";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkPrices } from "@/lib/product-price";
import { formatMoney } from "@/lib/seller-stats";
import styles from "./pieces.module.css";

/** A product with its price still to be written, and what that leaves you. */
export function PriceIt() {
  const id = useId();
  const [price, setPrice] = useState("12");
  const check = checkPrices(price, "");
  const cents = check.ok ? Math.round(check.price * 100) : 0;

  return (
    <Card className={styles.product} padding="none">
      <div className={styles.photo}>
        <Image
          alt={GOODS.can.alt}
          height={900}
          sizes="(min-width: 1024px) 420px, 80vw"
          src={goodImage("can")}
          width={900}
        />
      </div>
      <div className="flex flex-col gap-5 p-5 lg:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-title-2">{GOODS.can.name}</p>
          <Badge variant="secondary">{GOODS.can.kind}</Badge>
        </div>
        <div className="grid grid-cols-2 items-end gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>Your price, in dollars</Label>
            <Input
              aria-describedby={`${id}-keep`}
              id={id}
              inputMode="decimal"
              maxLength={7}
              onChange={(event) => setPrice(event.target.value)}
              value={price}
            />
          </div>
          <p
            aria-live="polite"
            className="text-body-sm text-muted-foreground"
            id={`${id}-keep`}
          >
            {check.ok && cents > 0 ? "You keep" : "On your store"}
            <span className="text-metric text-foreground block truncate tabular-nums">
              {check.ok && cents > 0 ? formatMoney(cents - feeOn(cents)) : null}
              {check.ok && cents === 0 ? "Free" : null}
              {check.ok ? null : "No price yet"}
            </span>
          </p>
        </div>
      </div>
    </Card>
  );
}
