"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { useLocale } from "@/lib/locale-context";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/volume-pricing";

/** Giorni lavorativi entro cui di solito spediamo (vedi testo "solitamente entro 7 giorni"). */
const SHIPPING_WORKING_DAYS = 7;

function addWorkingDays(from: Date, days: number): Date {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) added++;
  }
  return d;
}

/**
 * Data di spedizione stimata, calcolata lato client (evita mismatch di idratazione).
 * È una stima: il testo lo dice chiaramente.
 */
export default function DeliveryEstimate({
  inStock,
  shippingFrom,
}: {
  inStock: boolean;
  /** Costo di spedizione Italia, IVA inclusa: mostrato subito per evitare sorprese al checkout. */
  shippingFrom: number;
}) {
  const { formatPrice } = useLocale();
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const date = addWorkingDays(new Date(), SHIPPING_WORKING_DAYS);
    setLabel(
      date.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })
    );
  }, []);

  if (!inStock) return null;

  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-3 py-2.5 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <p className="leading-snug text-foreground">
        Ordina oggi: spedizione prevista entro{" "}
        <strong className="text-emerald-700 dark:text-emerald-300">{label ?? "7 giorni lavorativi"}</strong>
        <span className="block text-xs text-foreground">
          Spedizione in Italia da {formatPrice(shippingFrom)},{" "}
          <strong>gratis da {formatPrice(FREE_SHIPPING_THRESHOLD)}</strong> (escluse isole e Calabria).
        </span>
        <span className="block text-xs text-muted">Stima, soggetta a disponibilità. Ti confermiamo la data dopo l&apos;ordine.</span>
      </p>
    </div>
  );
}
