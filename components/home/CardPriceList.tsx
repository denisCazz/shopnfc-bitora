"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/data/products";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { minQuantityForProduct } from "@/lib/min-quantity";
import { printSurcharge, type PrintOption, type PrintPrices } from "@/lib/print-options";
import { roundMoney } from "@/lib/pricing";
import { freeShippingQuantity, isVolumeEligible, orderBreakdown } from "@/lib/volume-pricing";

export const PRICE_LIST_SLUG = "tessere-nfc-pvc-ntag213";
const QUANTITIES = [10, 25, 50, 100, 250];

type Side = Extract<PrintOption, "color1" | "color2">;

const TEXT: Record<Locale, {
  title: string; intro: string; side1: string; side2: string; sides: string; pieces: string; total: string; each: string;
  freeTag: string; cards: string; print1: string; print2: string; programming: string; included: string;
  shipping: string; free: string; sum: string; vat: string; noVat: string; hint: string; cta: string; note: string;
}> = {
  it: {
    title: "Quanto costano le tessere col tuo logo",
    intro: "Prezzo finito: tessera in PVC con chip NTAG213, stampa a colori, programmazione e spedizione.",
    side1: "Stampa su un lato", side2: "Fronte e retro", sides: "Tipo di stampa",
    pieces: "Tessere", total: "Totale", each: "l'una, tutto compreso", freeTag: "Spedizione gratis",
    cards: "{n} tessere NFC in PVC", print1: "Stampa a colori, 1 lato", print2: "Stampa a colori, 2 lati",
    programming: "Programmazione dei chip", included: "inclusa", shipping: "Spedizione in Italia", free: "gratis",
    sum: "Totale", vat: "IVA inclusa", noVat: "IVA esclusa", hint: "Da {n} tessere la spedizione è gratis.",
    cta: "Ordina {n} tessere", note: "Prima di stampare ricevi l'anteprima da approvare. Per isole e Calabria la spedizione ha un costo diverso.",
  },
  en: {
    title: "What cards with your logo cost",
    intro: "Final price: PVC card with NTAG213 chip, colour print, programming and Italian shipping.",
    side1: "Print on one side", side2: "Front and back", sides: "Print type",
    pieces: "Cards", total: "Total", each: "each, all included", freeTag: "Free shipping",
    cards: "{n} PVC NFC cards", print1: "Colour print, 1 side", print2: "Colour print, 2 sides",
    programming: "Chip programming", included: "included", shipping: "Shipping in Italy", free: "free",
    sum: "Total", vat: "VAT included", noVat: "VAT excluded", hint: "From {n} cards shipping is free.",
    cta: "Order {n} cards", note: "You approve a print preview before production. Shipping to other countries, Italian islands and Calabria costs differently.",
  },
  fr: {
    title: "Combien coûtent les cartes avec votre logo",
    intro: "Prix final : carte PVC avec puce NTAG213, impression couleur, programmation et livraison en Italie.",
    side1: "Impression d'un côté", side2: "Recto verso", sides: "Type d'impression",
    pieces: "Cartes", total: "Total", each: "l'unité, tout compris", freeTag: "Livraison offerte",
    cards: "{n} cartes NFC en PVC", print1: "Impression couleur, 1 face", print2: "Impression couleur, 2 faces",
    programming: "Programmation des puces", included: "incluse", shipping: "Livraison en Italie", free: "offerte",
    sum: "Total", vat: "TVA incluse", noVat: "Hors TVA", hint: "Dès {n} cartes, la livraison est offerte.",
    cta: "Commander {n} cartes", note: "Vous validez un aperçu avant l'impression. Autres pays, îles italiennes et Calabre : tarif de livraison différent.",
  },
  es: {
    title: "Cuánto cuestan las tarjetas con tu logo",
    intro: "Precio final: tarjeta de PVC con chip NTAG213, impresión a color, programación y envío en Italia.",
    side1: "Impresión por una cara", side2: "Anverso y reverso", sides: "Tipo de impresión",
    pieces: "Tarjetas", total: "Total", each: "cada una, todo incluido", freeTag: "Envío gratis",
    cards: "{n} tarjetas NFC de PVC", print1: "Impresión a color, 1 cara", print2: "Impresión a color, 2 caras",
    programming: "Programación de los chips", included: "incluida", shipping: "Envío en Italia", free: "gratis",
    sum: "Total", vat: "IVA incluido", noVat: "IVA no incluido", hint: "Desde {n} tarjetas el envío es gratis.",
    cta: "Pedir {n} tarjetas", note: "Apruebas una vista previa antes de imprimir. Otros países, islas italianas y Calabria tienen otra tarifa de envío.",
  },
};

/** Listino a prezzo finito: ogni riga è selezionabile e il conto a destra si aggiorna. */
export default function CardPriceList({
  products,
  printPrices,
  shippingFrom,
}: {
  products: Product[];
  printPrices: PrintPrices;
  /** Tariffa Italia, IVA inclusa. */
  shippingFrom: number;
}) {
  const { locale } = useLocale();
  const { dealerDiscount } = useUser();
  const { formatCatalogPrice, pricesIncludeVat } = useCatalogDisplayPrice();
  const [side, setSide] = useState<Side>("color1");
  const [picked, setPicked] = useState(50);

  const product = products.find((p) => p.slug === PRICE_LIST_SLUG);
  if (!product || (product.stockQuantity !== undefined && product.stockQuantity <= 0)) return null;

  const text = TEXT[locale];
  const minQuantity = minQuantityForProduct(product.minQuantity, product);
  const quantities = QUANTITIES.filter((q) => q >= minQuantity && (!product.stockQuantity || q <= product.stockQuantity));
  if (quantities.length === 0) return null;
  const quantity = quantities.includes(picked) ? picked : quantities[0];

  const rule = {
    goodsUnit: dealerDiscount ? roundMoney(product.price * (1 - dealerDiscount / 100)) : product.price,
    printSurcharge: printSurcharge(side, printPrices),
    volumeEligible: isVolumeEligible(minQuantity, Boolean(dealerDiscount)),
  };
  const rowFor = (q: number) => orderBreakdown({ ...rule, quantity: q, shippingFrom });
  const order = rowFor(quantity);
  const freeFrom = freeShippingQuantity({ ...rule, minQuantity });

  return (
    <section aria-labelledby="price-list" className="mt-14 bg-surface-alt">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
        <h2 id="price-list" className="text-3xl font-bold tracking-tight md:text-4xl">{text.title}</h2>
        <p className="mt-2 max-w-[62ch] text-muted">{text.intro}</p>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          <div>
            <div role="group" aria-label={text.sides} className="inline-flex rounded-full bg-surface p-1">
              {(["color1", "color2"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={side === s}
                  onClick={() => setSide(s)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    side === s ? "bg-ink text-white dark:bg-signal dark:text-ink" : "text-foreground hover:bg-surface-hover"
                  }`}
                >
                  {s === "color1" ? text.side1 : text.side2}
                </button>
              ))}
            </div>

            <fieldset className="mt-4">
              <legend className="sr-only">{text.pieces}</legend>
              {quantities.map((q) => {
                const row = rowFor(q);
                const selected = q === quantity;
                return (
                  <label
                    key={q}
                    className={`grid cursor-pointer grid-cols-[4.5rem_1fr_auto] items-center gap-x-3 rounded-xl px-4 py-3 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent ${
                      selected ? "bg-signal text-ink" : "hover:bg-surface"
                    }`}
                  >
                    <input
                      type="radio"
                      name="price-list-quantity"
                      value={q}
                      checked={selected}
                      onChange={() => setPicked(q)}
                      data-umami-event="price_list_quantity"
                      data-umami-event-qty={q}
                      className="sr-only"
                    />
                    <span className="font-display text-3xl font-extrabold tabular-nums">{q}</span>
                    <span className="text-sm leading-snug">
                      <strong className="font-display text-lg tabular-nums">{formatCatalogPrice(row.perPiece)}</strong>{" "}
                      <span className="whitespace-nowrap">{text.each}</span>
                    </span>
                    <span className="text-right leading-tight">
                      <span className="block font-bold tabular-nums">{formatCatalogPrice(row.total)}</span>
                      {row.shipping === 0 && <span className="block text-xs font-semibold">{text.freeTag}</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>
            {freeFrom !== null && freeFrom > minQuantity && (
              <p className="mt-3 px-4 text-sm font-semibold">{text.hint.replace("{n}", String(freeFrom))}</p>
            )}
          </div>

          <div className="rounded-2xl bg-surface p-6 text-foreground shadow-[0_14px_40px_rgba(22,32,58,0.10)]" aria-live="polite">
            <dl className="space-y-2.5 text-[15px]">
              {[
                [text.cards.replace("{n}", String(quantity)), formatCatalogPrice(order.goods)],
                [side === "color1" ? text.print1 : text.print2, formatCatalogPrice(order.print)],
                [text.programming, text.included],
                [text.shipping, order.shipping === 0 ? text.free : formatCatalogPrice(order.shipping)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="shrink-0 font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 border-t-2 border-dashed border-border pt-4">
                <dt>
                  <span className="font-display text-xl font-bold">{text.sum}</span>
                  <span className="ml-2 text-xs text-muted">{pricesIncludeVat ? text.vat : text.noVat}</span>
                </dt>
                <dd className="font-display text-4xl font-extrabold tabular-nums">{formatCatalogPrice(order.total)}</dd>
              </div>
            </dl>
            <Link
              href={`/products/${product.slug}?qta=${quantity}&stampa=${side}`}
              data-umami-event="price_list_order"
              data-umami-event-qty={quantity}
              className="mt-5 flex items-center justify-center rounded-full bg-accent px-6 py-3.5 font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              {text.cta.replace("{n}", String(quantity))}
            </Link>
            <p className="mt-4 text-xs leading-relaxed text-muted">{text.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
