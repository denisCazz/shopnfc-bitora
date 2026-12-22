"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarDays, KeyRound, Star, Wrench, IdCard } from "lucide-react";
import type { Product } from "@/data/products";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { useUser } from "@/lib/user-context";
import { USE_CASES } from "@/lib/use-cases";

/**
 * "Scegli per uso": il cliente parte dal problema che deve risolvere, non dal chip.
 * Ogni riquadro porta direttamente alla scheda del prodotto consigliato.
 */
const USES = [
  {
    icon: Star,
    title: "Recensioni e menu al tavolo",
    text: "Un tocco e il cliente apre il menu o lascia una recensione Google.",
    slug: "tag-nfc-ntag213-38mm",
  },
  {
    icon: IdCard,
    title: "Biglietto da visita digitale",
    text: "Tessera col tuo logo che apre contatti, sito e social.",
    slug: "tessere-nfc-pvc-ntag213",
  },
  {
    icon: CalendarDays,
    title: "Eventi e festival",
    text: "Braccialetti per ingressi, cashless e check-in veloci.",
    slug: "braccialetti-monouso-slim-ntag21x",
  },
  {
    icon: KeyRound,
    title: "Controllo accessi",
    text: "Kit pronto con lettore e tessere per porte e presenze.",
    slug: "kit-controllo-accessi-nfc",
  },
  {
    icon: BadgeCheck,
    title: "Gadget col tuo logo",
    text: "Portachiavi NFC da regalare a clienti e dipendenti.",
    slug: "portachiavi-nfc-ntag213",
  },
  {
    icon: Wrench,
    title: "Inventario e manutenzione",
    text: "Tag resistenti per macchinari, attrezzi e asset.",
    slug: "tag-industriali-ip68-ntag213",
  },
] as const;

export default function ShopByUse({ products }: { products: Product[] }) {
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const { dealerDiscount } = useUser();
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const items = USES.map((u) => ({ ...u, product: bySlug.get(u.slug) })).filter(
    (u): u is (typeof u & { product: Product }) => Boolean(u.product)
  );
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="shop-by-use" className="mx-auto w-full max-w-[1200px] px-5 pt-9 md:px-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="shop-by-use" className="text-2xl font-bold tracking-tight md:text-3xl">
            Cosa ti serve fare?
          </h2>
          <p className="text-sm text-muted">Scegli il tuo caso: ti portiamo al prodotto giusto, già pronto da ordinare.</p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {items.map(({ icon: Icon, title, text, product }) => {
          const unit = dealerDiscount ? product.price * (1 - dealerDiscount / 100) : product.price;
          return (
            <li key={product.slug}>
              <Link
                href={`/products/${product.slug}`}
                data-umami-event="shop_by_use"
                data-umami-event-use={title}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-sky-500/10"
              >
                <div className="relative aspect-[4/3] bg-gradient-to-br from-stone-50 to-sky-50/40 dark:from-slate-900 dark:to-sky-950/30">
                  {product.image && (
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 50vw, 200px"
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="text-sm font-bold leading-snug text-foreground group-hover:text-accent">{title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{text}</p>
                  <p className="mt-auto flex items-center justify-between pt-2 text-xs">
                    <span className="text-muted">
                      {(product.minQuantity ?? 10) > 1 ? "da " : ""}
                      <strong className="text-sm text-foreground">{formatCatalogPrice(unit)}</strong>
                      {(product.minQuantity ?? 10) > 1 ? "/pz" : ""}
                    </span>
                    <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <span className="text-muted">Come funziona:</span>
        {USE_CASES.map((u) => (
          <Link key={u.slug} href={`/soluzioni/${u.slug}`} className="font-medium text-accent hover:underline">
            {u.label}
          </Link>
        ))}
      </p>
    </section>
  );
}
