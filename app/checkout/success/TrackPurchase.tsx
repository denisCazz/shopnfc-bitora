"use client";

import { useEffect } from "react";
import { consumePendingPurchase, trackEvent } from "@/lib/analytics";

/** Invia l'evento `purchase` una sola volta per ordine. */
export default function TrackPurchase({ orderId }: { orderId: string | null }) {
  useEffect(() => {
    const pending = consumePendingPurchase();
    if (!pending) return;

    const doneKey = orderId ? `shopnfc_purchase_tracked_${orderId}` : null;
    try {
      if (doneKey && localStorage.getItem(doneKey)) return;
      if (doneKey) localStorage.setItem(doneKey, "1");
    } catch {
      /* ignore */
    }

    // Aspetta che gtag (caricato afterInteractive) sia disponibile
    const send = () =>
      trackEvent("purchase", {
        transaction_id: orderId ?? undefined,
        value: pending.value,
        currency: pending.currency,
        payment_type: pending.payment_type,
        ...(pending.coupon ? { coupon: pending.coupon } : {}),
        items: pending.items,
      });
    // Niente cleanup: il dato è già stato consumato, l'invio deve partire comunque
    window.setTimeout(send, 1200);
  }, [orderId]);

  return null;
}
