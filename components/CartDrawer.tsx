"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Trash2, ShoppingBag, ShieldCheck, Cpu, Headphones, Truck, TrendingDown } from "lucide-react";
import { useCart, cartLineId } from "@/lib/cart-context";
import { useLocale } from "@/lib/locale-context";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import FreeQuantityInput from "@/components/FreeQuantityInput";
import { useUser } from "@/lib/user-context";
import {
  FREE_SHIPPING_THRESHOLD,
  isVolumeEligible,
  nextVolumeTier,
  quantityByProduct,
  volumeUnitPrice,
} from "@/lib/volume-pricing";

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalItems, totalPrice } = useCart();
  const { t } = useLocale();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const { dealerDiscount } = useUser();
  const qtyByProduct = quantityByProduct(items);
  const missingForFreeShipping = Math.max(0, Math.round((FREE_SHIPPING_THRESHOLD - totalPrice) * 100) / 100);
  const freeShippingProgress = Math.min(100, (totalPrice / FREE_SHIPPING_THRESHOLD) * 100);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="absolute right-0 top-0 h-full w-full sm:max-w-md bg-surface shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold text-foreground">
              {t("cart.title")}{" "}
              {totalItems > 0 && (
                <span className="text-sm font-normal text-muted">
                  ({totalItems} {totalItems === 1 ? t("cart.item") : t("cart.items")})
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={closeCart}
            className="p-2 rounded-xl hover:bg-surface-hover transition-colors"
            aria-label="Chiudi carrello"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-5 text-center">
            <div className="w-20 h-20 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
              <ShoppingBag className="w-9 h-9 text-muted/40" />
            </div>
            <p className="text-foreground font-semibold mb-1">{t("cart.empty")}</p>
            <p className="text-sm text-muted mb-6">{t("cart.empty.cta")}</p>
            <button
              onClick={closeCart}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-white text-sm font-semibold hover:shadow-lg hover:shadow-sky-500/25 transition-all"
            >
              {t("cart.continue")}
            </button>
          </div>
        ) : (
          <>
            {/* Spedizione gratuita: barra di avanzamento */}
            <div className="border-b border-border px-5 py-3">
              <p className="flex items-center gap-2 text-xs text-foreground">
                <Truck className={`h-4 w-4 shrink-0 ${missingForFreeShipping === 0 ? "text-emerald-600" : "text-accent"}`} />
                {missingForFreeShipping === 0 ? (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Spedizione gratuita in Italia (escluse isole e Calabria)
                  </span>
                ) : (
                  <span>
                    Ti mancano <strong>{formatCatalogPrice(missingForFreeShipping)}</strong> per la{" "}
                    <strong>spedizione gratuita</strong> in Italia (escluse isole e Calabria)
                  </span>
                )}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${missingForFreeShipping === 0 ? "bg-emerald-500" : "bg-accent"}`}
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.map((item) => {
                const productQty = qtyByProduct.get(item.id) ?? item.quantity;
                const eligible = isVolumeEligible(item.minQuantity, Boolean(dealerDiscount));
                const next = eligible ? nextVolumeTier(productQty) : null;
                const basePrice = item.listPrice ?? item.price;
                return (
                <div
                  key={cartLineId(item)}
                  className="flex gap-3 bg-stone-50/60 dark:bg-stone-800/40 rounded-xl p-3 border border-border/50"
                >
                  {/* Thumbnail */}
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative w-20 h-20 rounded-lg bg-surface border border-border overflow-hidden shrink-0"
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-muted/30">
                          {item.name.charAt(0)}
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="text-sm font-medium text-foreground line-clamp-2 hover:text-accent transition-colors"
                    >
                      {item.name}
                    </Link>
                    {item.lineNotes && (
                      <p className="text-xs text-muted mt-0.5 line-clamp-2">{item.lineNotes}</p>
                    )}
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <div className="text-accent font-bold text-sm">
                        {item.volumePercent ? (
                          <span className="mr-1 text-[11px] font-normal text-muted line-through">
                            {formatCatalogPrice(basePrice)}
                          </span>
                        ) : null}
                        {formatCatalogPrice(item.price)}{" "}
                        <span className="text-[11px] font-semibold text-muted">{t("product.price_each")}</span>
                      </div>
                      {item.quantity > 1 && (
                        <span className="text-xs font-semibold text-foreground tabular-nums">
                          Tot: {formatCatalogPrice(item.price * item.quantity)}
                        </span>
                      )}
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-start justify-between mt-2">
                      <FreeQuantityInput
                        value={item.quantity}
                        min={item.minQuantity ?? 1}
                        variant="drawer"
                        minError={t("checkout.min_qty").replace(
                          "{qty}",
                          String(item.minQuantity ?? 1)
                        )}
                        decreaseLabel="Diminuisci quantità"
                        increaseLabel="Aumenta quantità"
                        onChange={(next) => updateQuantity(item.id, next, item.lineKey)}
                      />

                      <button
                        onClick={() => removeItem(item.id, item.lineKey)}
                        className="p-1.5 rounded-lg text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        aria-label="Rimuovi prodotto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.volumePercent ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Sconto quantità −{item.volumePercent}% applicato
                      </p>
                    ) : null}
                    {next && (
                      <button
                        type="button"
                        data-umami-event="cart_volume_nudge"
                        onClick={() => updateQuantity(item.id, item.quantity + (next.minQty - productQty), item.lineKey)}
                        className="mt-1.5 flex w-full items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2 py-1.5 text-left text-[11px] text-foreground hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/30"
                      >
                        <TrendingDown className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>
                          +{next.minQty - productQty} pz e paghi{" "}
                          <strong>
                            {formatCatalogPrice(volumeUnitPrice(basePrice, next.minQty, item.printSurcharge ?? 0))}/pz
                          </strong>{" "}
                          (−{next.percent}%)
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="border-t border-border px-5 py-4 space-y-3 bg-surface">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">{t("cart.subtotal")}</span>
                <span className="text-lg font-bold text-foreground">{formatCatalogPrice(totalPrice)}</span>
              </div>
              <p className="text-xs text-muted">{t("cart.shipping_note")}</p>
              <ul className="grid grid-cols-3 gap-2 text-[11px] text-muted">
                {[
                  { icon: ShieldCheck, k: "cart.trust_secure" },
                  { icon: Cpu, k: "cart.trust_programming" },
                  { icon: Headphones, k: "cart.trust_support" },
                ].map(({ icon: Icon, k }) => (
                  <li key={k} className="flex flex-col items-center gap-1 text-center rounded-lg bg-background border border-border/60 px-1.5 py-2">
                    <Icon className="w-4 h-4 text-accent" />
                    {t(k)}
                  </li>
                ))}
              </ul>
              {items.some((i) => i.printOption && i.printOption !== "none") && (
                <p className="text-xs rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-800/40 px-3 py-2 text-foreground">
                  {t("cart.print_next")}
                </p>
              )}
              <Link
                href="/checkout"
                onClick={closeCart}
                className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-white font-semibold hover:shadow-lg hover:shadow-sky-500/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 block text-center"
              >
                {t("cart.checkout")}
              </Link>
              <button
                onClick={closeCart}
                className="w-full py-2.5 px-6 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
              >
                {t("cart.continue")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
