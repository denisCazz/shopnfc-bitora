"use client";

import type { Product } from "@/data/products";
import ProductCard from "@/components/ProductCard";

/**
 * Prodotti più visti nello shop (dati Umami, ultimi 60 giorni).
 * Lista curata a mano: aggiornarla quando cambiano le pagine più viste.
 */
const MOST_VIEWED_SLUGS = [
  "tessere-nfc-pvc-ntag213",
  "braccialetti-nfc-silicone-ntag213",
  "tessere-nfc-bambu-ntag213",
  "tag-nfc-ntag213-22mm",
  "portachiavi-nfc-ntag213",
] as const;

export default function MostViewed({ products }: { products: Product[] }) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const items = MOST_VIEWED_SLUGS.map((s) => bySlug.get(s)).filter((p): p is Product => Boolean(p));
  if (items.length < 3) return null;

  return (
    <section aria-labelledby="most-viewed" className="mx-auto w-full max-w-[1200px] px-5 pt-10 md:px-8">
      <div className="mb-4">
        <h2 id="most-viewed" className="text-2xl font-bold tracking-tight md:text-3xl">
          I più visti
        </h2>
        <p className="text-sm text-muted">I prodotti che i clienti guardano di più in questo periodo.</p>
      </div>
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scrollbar-none md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
        {items.map((p, i) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto">
            <ProductCard product={p} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
