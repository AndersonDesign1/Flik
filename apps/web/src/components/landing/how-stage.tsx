"use client";

import {
  CreditCardIcon as Card,
  CheckIcon as Check,
  DownloadSimpleIcon as Download,
  EnvelopeSimpleIcon as Envelope,
  FileZipIcon as FileZip,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { useClaimName } from "@/components/landing/claim-name";
import {
  feeOn,
  GOODS,
  goodImage,
  keepOf,
  STORE_ADDRESS,
  usd,
} from "@/components/landing/goods";
import { slugify } from "@/lib/slugify";
import { cn } from "@/lib/utils";
import styles from "./how.module.css";

const { file, name, price } = GOODS.box;
const PRICE = usd(price, true);
const KEEP = usd(keepOf(price));

function File({ className, part }: { className?: string; part: string }) {
  return (
    <div className={cn(styles.file, className)} data-part={part}>
      <FileZip weight="light" />
      <span>{file}</span>
    </div>
  );
}

/** The window the file is dropped on. */
function Upload() {
  return (
    <div className={cn(styles.card, styles.upload)} data-part="upload">
      <b className={styles.heading}>New product</b>
      <div className={styles.drop} data-part="drop">
        <span className={styles.hint} data-part="hint">
          Drop your file here
        </span>
        <span className={styles.zone} data-part="zone" />
        <span className={styles.filename} data-part="filename">
          {file}
        </span>
        <span className={styles.bar} data-part="bar">
          <s data-part="fill" />
        </span>
      </div>
      <p className={styles.line}>
        <span>Name</span>
        <span>{name}</span>
      </p>
      <span className={styles.button} data-part="add">
        Put it on the shelf
      </span>
    </div>
  );
}

function Pricing() {
  return (
    <div className={cn(styles.card, styles.pricing)} data-part="pricing">
      <span>Your price</span>
      <b className={styles.amount}>
        {[...PRICE].map((sign, index) => (
          // The same three signs every time, typed one after the other.
          // biome-ignore lint/suspicious/noArrayIndexKey: never reordered
          <span data-part={index ? "digit" : undefined} key={index}>
            {sign}
          </span>
        ))}
      </b>
      <p className={styles.line}>
        <span>Flik fee on Starter, 7%</span>
        <span data-part="sum">−{usd(feeOn(price))}</span>
      </p>
      <p className={cn(styles.line, styles.strong)}>
        <span>You keep</span>
        <span data-part="sum">{KEEP}</span>
      </p>
    </div>
  );
}

function StoreWindow({ shop, slug }: { shop: string; slug: string }) {
  return (
    <div className={cn(styles.card, styles.window)}>
      <div className={styles.address}>
        <span className={styles.url} data-part="url">
          {STORE_ADDRESS}
          {slug}
        </span>
        <span className={styles.copy} data-part="copy">
          <span data-part="copy-from">Copy link</span>
          <span className={styles.copied} data-part="copy-to">
            <Check weight="bold" />
            Copied
          </span>
        </span>
      </div>
      <div className={styles.page}>
        <div className={styles.alcove} />
        <div className={styles.about}>
          <b className={styles.shop}>{shop}</b>
          <p className={cn(styles.line, styles.strong)}>
            <span>{name}</span>
            <span>{PRICE}</span>
          </p>
          <span className={styles.button}>Buy now</span>
        </div>
      </div>
    </div>
  );
}

function Phone({ slug }: { slug: string }) {
  return (
    <div className={styles.phone}>
      <div className={styles.screen}>
        <span className={styles.bubble} data-part="address">
          <span>
            {STORE_ADDRESS}
            {slug}
          </span>
        </span>
        <div className={styles.views}>
          <div className={cn(styles.view, styles.buy)} data-part="buy">
            <div className={styles.thumb}>
              <Image
                alt=""
                height={300}
                sizes="300px"
                src={goodImage("box")}
                width={300}
              />
            </div>
            <p className={cn(styles.line, styles.strong)}>
              <span>{name}</span>
              <span>{PRICE}</span>
            </p>
            <p className={styles.field}>
              <Envelope />
              Email
            </p>
            <p className={styles.field}>
              <Card />
              Card number
            </p>
            <span className={styles.button} data-part="pay">
              Pay {PRICE}
            </span>
          </div>
          <div className={cn(styles.view, styles.paid)}>
            <span className={styles.tick} data-part="done">
              <Check weight="bold" />
            </span>
            <b className={styles.heading} data-part="done">
              Paid. It’s yours.
            </b>
            <p data-part="done">Your file is ready.</p>
            <div className={styles.got} data-part="done">
              <span className={styles.slot} data-part="slot">
                <File part="got" />
              </span>
              <span>{file}</span>
            </div>
            <span className={styles.button} data-part="done">
              <Download />
              Download
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * A long shelf with four stops, from day to night, and a camera that follows
 * the kit along it. The markup is the finished scene at the last stop, so it
 * is complete without a script. It shows what the steps say, so screen readers
 * skip it.
 */
export function HowStage() {
  const typed = useClaimName().trim();
  const slug = slugify(typed) || "yourname";
  const shop = typed ? `${typed}’s shelf` : "Your shelf";

  return (
    <div aria-hidden="true" className={styles.stage} data-stage>
      <div className={styles.world} data-part="world">
        <div className={styles.stop}>
          <Upload />
          <i className={styles.kit} data-part="kit-1" />
          <File className={styles.dropped} part="file" />
        </div>
        <div className={styles.stop}>
          <Pricing />
          <i className={styles.kit} data-part="kit-2" />
        </div>
        <div className={styles.stop}>
          <StoreWindow shop={shop} slug={slug} />
          <i className={styles.kit} data-part="kit-3" />
        </div>
        <div className={styles.stop}>
          <Phone slug={slug} />
          <File className={styles.sent} part="sent" />
          <div className={styles.kit} data-part="kit">
            <Image
              alt=""
              className={styles.box}
              height={900}
              sizes="600px"
              src={goodImage("box")}
              width={900}
            />
            <div className={styles.hang} data-part="hang">
              <div className={styles.tag} data-part="tag">
                <span>
                  <b>{PRICE}</b>
                  You keep {KEEP}
                </span>
                <span className={styles.sold}>
                  <b>Sold</b>
                  You keep {KEEP}
                </span>
              </div>
            </div>
          </div>
        </div>
        <span className={styles.link} data-part="link">
          {STORE_ADDRESS}
          {slug}
        </span>
      </div>
      <div className={styles.board} />
    </div>
  );
}
