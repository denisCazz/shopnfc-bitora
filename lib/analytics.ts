"use client";

/**
 * Eventi e-commerce verso GA4 (solo se l'utente ha accettato i cookie e gtag è caricato)
 * e Umami (cookieless, sempre attivo).
 */

type Gtag = (...args: unknown[]) => void;
type Umami = { track: (name: string, data?: Record<string, unknown>) => void };

declare global {
  interface Window {
    gtag?: Gtag;
    umami?: Umami;
  }
}

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
};

export function trackEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", name, params);
  } catch {
    /* ignore */
  }
  try {
    // Umami accetta solo dati piatti: niente array di item
    const flat: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(params)) {
      if (k !== "items") flat[k] = v;
    }
    window.umami?.track(name, flat);
  } catch {
    /* ignore */
  }
}

const PENDING_PURCHASE_KEY = "shopnfc_pending_purchase";

export type PendingPurchase = {
  value: number;
  currency: string;
  payment_type: string;
  coupon?: string;
  items: AnalyticsItem[];
};

/** Salvato prima del redirect al pagamento, letto dalla pagina di conferma. */
export function savePendingPurchase(p: PendingPurchase) {
  try {
    sessionStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

export function consumePendingPurchase(): PendingPurchase | null {
  try {
    const raw = sessionStorage.getItem(PENDING_PURCHASE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_PURCHASE_KEY);
    return JSON.parse(raw) as PendingPurchase;
  } catch {
    return null;
  }
}
