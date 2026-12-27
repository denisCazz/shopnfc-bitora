/**
 * Sconti quantità e soglia di spedizione gratuita.
 *
 * Unica fonte di verità, usata sia dal carrello (client) sia da /api/checkout (server),
 * così il prezzo mostrato è sempre quello addebitato.
 *
 * Margine: il prezzo vetrina è listino × ricarico (default 1.8). Con lo sconto massimo
 * del 20% resta un ricarico di 1.44 sul listino.
 */

import { roundMoney } from "@/lib/pricing";
import type { ShippingZone } from "@/lib/shipping";

export type VolumeTier = { minQty: number; percent: number };

/** Fasce ordinate dalla più bassa alla più alta. */
export const VOLUME_TIERS: readonly VolumeTier[] = [
  { minQty: 50, percent: 5 },
  { minQty: 100, percent: 10 },
  { minQty: 250, percent: 15 },
  { minQty: 500, percent: 20 },
] as const;

/** Spedizione gratuita (solo tariffa base, esclusi sovrapprezzi fragili) sopra questa soglia, IVA inclusa. */
export const FREE_SHIPPING_THRESHOLD = 99;
export const FREE_SHIPPING_ZONES: readonly ShippingZone[] = ["italy"];

/**
 * Lo sconto quantità vale per i prodotti venduti a lotti (minimo > 1 pezzo).
 * Kit e articoli singoli ne sono esclusi. I rivenditori hanno già il loro sconto e non cumulano.
 */
export function isVolumeEligible(minQuantity: number | undefined, isDealer: boolean): boolean {
  if (isDealer) return false;
  return (minQuantity ?? 10) > 1;
}

export function volumeTierFor(quantity: number): VolumeTier | null {
  let found: VolumeTier | null = null;
  for (const tier of VOLUME_TIERS) {
    if (quantity >= tier.minQty) found = tier;
  }
  return found;
}

export function nextVolumeTier(quantity: number): VolumeTier | null {
  return VOLUME_TIERS.find((t) => quantity < t.minQty) ?? null;
}

/** Prezzo unitario dopo lo sconto quantità (lo sconto non si applica al sovrapprezzo stampa). */
export function volumeUnitPrice(baseUnit: number, quantity: number, printSurcharge = 0): number {
  const tier = volumeTierFor(quantity);
  if (!tier) return roundMoney(baseUnit);
  const goods = baseUnit - printSurcharge;
  return roundMoney(goods * (1 - tier.percent / 100) + printSurcharge);
}

/**
 * Totale del lotto minimo acquistabile (es. 10 pz): è il prezzo che Google Merchant e i dati
 * strutturati devono dichiarare quando il pezzo singolo non si può comprare.
 */
export function minOrderTotal(unitPrice: number, minQuantity: number): number {
  const unit = isVolumeEligible(minQuantity, false) ? volumeUnitPrice(unitPrice, minQuantity) : unitPrice;
  return roundMoney(unit * minQuantity);
}

export function qualifiesForFreeShipping(productsGross: number, zone: ShippingZone): boolean {
  return FREE_SHIPPING_ZONES.includes(zone) && productsGross >= FREE_SHIPPING_THRESHOLD;
}

/**
 * Conto completo di una riga: merce, stampa, spedizione Italia e totale (tutto IVA inclusa).
 * Usa le stesse regole del checkout, così l'esempio in vetrina è il prezzo che si paga.
 */
export function orderBreakdown(opts: {
  /** Prezzo unitario della merce, senza stampa. */
  goodsUnit: number;
  printSurcharge?: number;
  quantity: number;
  volumeEligible: boolean;
  shippingFrom: number;
}) {
  const surcharge = opts.printSurcharge ?? 0;
  const fullUnit = roundMoney(opts.goodsUnit + surcharge);
  const unit = opts.volumeEligible ? volumeUnitPrice(fullUnit, opts.quantity, surcharge) : fullUnit;
  const subtotal = roundMoney(unit * opts.quantity);
  const print = roundMoney(surcharge * opts.quantity);
  const shipping = qualifiesForFreeShipping(subtotal, "italy") ? 0 : opts.shippingFrom;
  const total = roundMoney(subtotal + shipping);
  return {
    unit,
    fullUnit,
    goods: roundMoney(subtotal - print),
    print,
    subtotal,
    shipping,
    total,
    perPiece: roundMoney(total / opts.quantity),
  };
}

/** Quantità più bassa con cui questo solo prodotto raggiunge la spedizione gratuita (null se irraggiungibile). */
export function freeShippingQuantity(opts: {
  goodsUnit: number;
  printSurcharge?: number;
  minQuantity: number;
  volumeEligible: boolean;
  maxQuantity?: number;
}): number | null {
  if (!(opts.goodsUnit > 0)) return null;
  const limit = opts.maxQuantity ?? 5000;
  for (let q = opts.minQuantity; q <= limit; q++) {
    if (orderBreakdown({ ...opts, quantity: q, shippingFrom: 0 }).subtotal >= FREE_SHIPPING_THRESHOLD) return q;
  }
  return null;
}

/** Somma le quantità per prodotto: righe diverse dello stesso prodotto contano insieme per la fascia. */
export function quantityByProduct(items: { id: number; quantity: number }[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const i of items) map.set(i.id, (map.get(i.id) ?? 0) + i.quantity);
  return map;
}
