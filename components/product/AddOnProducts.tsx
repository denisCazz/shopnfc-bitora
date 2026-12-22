"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { minQuantityForProduct } from "@/lib/min-quantity";
import { productNeedsBoardProgrammingOption } from "@/lib/product-board-options";

export type AddOnProduct = {
  id: number;
  name: string;
  name_it?: string;
  name_en?: string;
  name_fr?: string;
  name_es?: string;
  slug: string;
  categorySlug: string;
  price: number;
  image: string | null;
  weight?: number | null;
  stockQuantity?: number;
  minQuantity?: number;
};

/**
 * "Completa il tuo ordine": prodotti correlati aggiungibili al carrello con un tocco,
 * alla quantità minima. Quelli che richiedono configurazione portano alla scheda.
 */
export default function AddOnProducts({ products }: { products: AddOnProduct[] }) {
  const { addItem } = useCart();
  const { locale } = useLocale();
  const { dealerDiscount } = useUser();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const [added, setAdded] = useState<number | null>(null);

  if (products.length === 0) return null;

  return (
    <section className="mt-16" aria-labelledby="add-ons">
      <h2 id="add-ons" className="text-xl font-bold text-foreground">
        Completa il tuo ordine
      </h2>
      <p className="mb-6 text-sm text-muted">Aggiungili ora e ricevi tutto in un&apos;unica spedizione.</p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.map((p) => {
          const name =
            (locale !== "it" && (p[`name_${locale}` as "name_en"] as string | undefined)) || p.name_it || p.name;
          const unit = dealerDiscount ? p.price * (1 - dealerDiscount / 100) : p.price;
          const minQ = minQuantityForProduct(p.minQuantity, p);
          const outOfStock = p.stockQuantity !== undefined && p.stockQuantity <= 0;
          const needsConfig = productNeedsBoardProgrammingOption({ categorySlug: p.categorySlug, name_it: name });
          const isAdded = added === p.id;
          return (
            <div
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-accent/30 hover:shadow-lg hover:shadow-sky-500/10"
            >
              <Link href={`/products/${p.slug}`} className="group">
                <div className="relative aspect-[4/3] bg-white">
                  {p.image ? (
                    <Image src={p.image} alt={name} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-contain p-4" />
                  ) : null}
                </div>
                <div className="px-3 pt-3">
                  <h3 className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-accent">{name}</h3>
                  <p className="mt-1 text-sm font-bold text-accent tabular-nums">
                    {formatCatalogPrice(unit)}
                    {minQ > 1 && <span className="ml-1 text-xs font-normal text-muted">/pz · min. {minQ}</span>}
                  </p>
                </div>
              </Link>
              <div className="mt-auto p-3">
                {needsConfig || outOfStock ? (
                  <Link
                    href={`/products/${p.slug}`}
                    className="flex w-full items-center justify-center rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground hover:border-accent/40"
                  >
                    {outOfStock ? "Vedi disponibilità" : "Configura"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    data-umami-event="add_on_add"
                    data-umami-event-product={p.slug}
                    onClick={() => {
                      addItem(
                        { id: p.id, name, slug: p.slug, price: unit, image: p.image, weight: p.weight, minQuantity: minQ },
                        minQ
                      );
                      setAdded(p.id);
                      setTimeout(() => setAdded((cur) => (cur === p.id ? null : cur)), 1600);
                    }}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      isAdded
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "bg-accent text-accent-foreground hover:bg-accent-hover"
                    }`}
                  >
                    {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {isAdded
                      ? "Aggiunto"
                      : minQ > 1
                        ? `Aggiungi ${minQ} pz · ${formatCatalogPrice(unit * minQ)}`
                        : `Aggiungi · ${formatCatalogPrice(unit)}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
