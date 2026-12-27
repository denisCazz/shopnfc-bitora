"use client";

import { AlertCircle, Check, ShoppingCart } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";

const TEXT: Record<Locale, { pieces: string; shipping: string; free: string; reach: string }> = {
  it: { pieces: "{n} pz", shipping: "+ {amount} di spedizione in Italia", free: "Spedizione in Italia gratis", reach: "Gratis con {n} pz" },
  en: { pieces: "{n} pcs", shipping: "+ {amount} shipping in Italy", free: "Free shipping in Italy", reach: "Free with {n} pcs" },
  fr: { pieces: "{n} pcs", shipping: "+ {amount} de livraison en Italie", free: "Livraison offerte en Italie", reach: "Offerte dès {n} pcs" },
  es: { pieces: "{n} uds", shipping: "+ {amount} de envío en Italia", free: "Envío gratis en Italia", reach: "Gratis con {n} uds" },
};

/**
 * Totale e pulsanti d'acquisto. Resta agganciato al fondo dello schermo finché
 * si configura il prodotto, così prezzo e azione non escono mai dalla vista.
 */
export default function OrderSummary({
  quantity,
  unit,
  fullUnit,
  subtotal,
  shipping,
  freeShippingQty,
  onQuantity,
  added,
  error,
  onAdd,
  onBuyNow,
}: {
  quantity: number;
  unit: number;
  fullUnit: number;
  subtotal: number;
  /** Spedizione Italia per questo totale: 0 = gratis. */
  shipping: number;
  freeShippingQty: number | null;
  onQuantity: (n: number) => void;
  added: boolean;
  error?: string | null;
  onAdd: () => void;
  onBuyNow?: () => void;
}) {
  const { t, locale } = useLocale();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const text = TEXT[locale];

  return (
    <div className="sticky bottom-0 z-20 -mx-5 -mb-5 rounded-b-2xl border-t border-border bg-surface px-5 pb-4 pt-3 shadow-[0_-10px_24px_-14px_rgba(22,32,58,0.35)]">
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm leading-snug text-muted">
          <span className="block font-semibold text-foreground tabular-nums">
            {text.pieces.replace("{n}", String(quantity))} ×{" "}
            {unit < fullUnit && <span className="font-normal text-muted line-through">{formatCatalogPrice(fullUnit)}</span>}{" "}
            {formatCatalogPrice(unit)}
          </span>
          {shipping === 0 ? (
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">{text.free}</span>
          ) : (
            text.shipping.replace("{amount}", formatCatalogPrice(shipping))
          )}
        </p>
        <p className="shrink-0 font-display text-3xl font-extrabold leading-none text-foreground tabular-nums" aria-live="polite">
          {formatCatalogPrice(subtotal)}
        </p>
      </div>

      {shipping > 0 && freeShippingQty !== null && freeShippingQty > quantity && (
        <button
          type="button"
          onClick={() => onQuantity(freeShippingQty)}
          data-umami-event="free_shipping_nudge"
          className="mt-1 text-sm font-semibold text-accent underline underline-offset-4"
        >
          {text.reach.replace("{n}", String(freeShippingQty))}
        </button>
      )}

      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-red-600 dark:text-red-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          onClick={onAdd}
          className={`flex min-w-0 flex-[1.2] items-center justify-center gap-2 rounded-full px-2 py-3 sm:flex-1 sm:px-3 text-sm font-bold transition-colors ${
            added
              ? "bg-emerald-600 text-white"
              : onBuyNow
                ? "bg-accent-soft text-accent hover:bg-accent hover:text-accent-foreground"
                : "bg-accent text-accent-foreground hover:bg-accent-hover"
          }`}
        >
          {added ? <Check className="h-4 w-4 shrink-0" /> : <ShoppingCart className="hidden h-4 w-4 shrink-0 sm:block" />}
          {added ? t("product.added") : t("product.add_to_cart")}
        </button>
        {onBuyNow && (
          <button
            type="button"
            onClick={onBuyNow}
            className="flex min-w-0 flex-1 items-center justify-center rounded-full bg-accent px-3 py-3 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            {t("product.buy_now")}
          </button>
        )}
      </div>
    </div>
  );
}
