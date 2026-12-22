"use client";

import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { useUser } from "@/lib/user-context";

/**
 * Barra fissa in basso su mobile: compare quando il box d'acquisto (#acquista)
 * esce dallo schermo e riporta lì con un tocco.
 */
export default function MobileBuyBar({
  price,
  minQuantity,
  inStock,
}: {
  price: number;
  minQuantity: number;
  inStock: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const { dealerDiscount } = useUser();
  const unit = dealerDiscount ? price * (1 - dealerDiscount / 100) : price;

  useEffect(() => {
    const target = document.getElementById("acquista");
    if (!target) return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, []);

  if (!inStock) return null;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur-md transition-transform duration-300 lg:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-lg font-bold text-foreground tabular-nums">{formatCatalogPrice(unit)}</p>
          <p className="text-xs text-muted">{minQuantity > 1 ? `al pezzo · min. ${minQuantity} pz` : "prezzo"}</p>
        </div>
        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={() => document.getElementById("acquista")?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-accent-foreground shadow-lg shadow-sky-500/25 active:scale-[0.98]"
        >
          <ShoppingCart className="h-4 w-4" />
          Ordina ora
        </button>
      </div>
    </div>
  );
}
