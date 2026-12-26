import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { PublicProductDetailData } from "@/components/storefront/public-product-detail";
import { PublicProductDetail } from "@/components/storefront/public-product-detail";
import { CurrencyProvider } from "@/contexts/currency-context";
import { fetchPublicQuery } from "@/lib/auth-server";
import { readCurrency } from "@/lib/currency-server";
import { api } from "../../../../../convex/_generated/api";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

/** Asked for by the page and its title, fetched once. */
const readProduct = cache((slugOrId: string) =>
  fetchPublicQuery(api.products.getPublicProductBySlug, { slugOrId })
);

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const product = await readProduct((await params).id);
  return product ? { title: `${product.name} · Flik` } : {};
}

export default async function ProductPage({ params }: ProductPageProps) {
  const [product, currency] = await Promise.all([
    params.then(({ id }) => readProduct(id)),
    readCurrency(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <CurrencyProvider value={currency}>
      <PublicProductDetail product={product as PublicProductDetailData} />
    </CurrencyProvider>
  );
}
