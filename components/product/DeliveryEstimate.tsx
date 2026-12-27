"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Truck } from "lucide-react";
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
    <ul className="space-y-1.5 text-sm leading-snug text-foreground">
      <li className="flex items-start gap-2.5">
        <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <span>
          Spedizione prevista entro <strong>{label ?? "7 giorni lavorativi"}</strong>
          <span className="block text-xs text-muted">Stima, soggetta a disponibilità. Ti confermiamo la data dopo l&apos;ordine.</span>
        </span>
      </li>
      <li className="flex items-start gap-2.5">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <span>
          Spedizione in Italia da {formatPrice(shippingFrom)}, <strong>gratis da {formatPrice(FREE_SHIPPING_THRESHOLD)}</strong>
          <span className="block text-xs text-muted">Escluse isole e Calabria.</span>
        </span>
      </li>
    </ul>
  );
}
