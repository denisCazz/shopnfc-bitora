"use client";

import { TrendingDown } from "lucide-react";
import { roundMoney } from "@/lib/pricing";
import { nextVolumeTier, VOLUME_TIERS, volumeTierFor, volumeUnitPrice } from "@/lib/volume-pricing";

/**
 * Fasce di sconto quantità sotto lo stepper: mostra il prezzo per fascia,
 * il risparmio attuale e quanti pezzi mancano alla fascia successiva.
 * Chi chiama decide se il prodotto è idoneo (vedi isVolumeEligible).
 */
export default function VolumeTierHint({
  unitPrice,
  printSurcharge = 0,
  quantity,
  max,
  onSelect,
  format,
}: {
  /** Prezzo unitario pieno (eventuale stampa inclusa). */
  unitPrice: number;
  printSurcharge?: number;
  quantity: number;
  max?: number;
  onSelect: (qty: number) => void;
  format: (n: number) => string;
}) {
  const current = volumeTierFor(quantity);
  const next = nextVolumeTier(quantity);
  const saving = current ? roundMoney((unitPrice - volumeUnitPrice(unitPrice, quantity, printSurcharge)) * quantity) : 0;
  const tiers = VOLUME_TIERS.filter((t) => !max || t.minQty <= max);
  if (tiers.length === 0) return null;

  return (
    <div className="space-y-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        <TrendingDown className="h-3.5 w-3.5" />
        Più ne prendi, meno paghi al pezzo
      </p>
      <div className="grid grid-cols-4 gap-1.5">
        {tiers.map((t) => {
          const active = current?.minQty === t.minQty;
          return (
            <button
              key={t.minQty}
              type="button"
              onClick={() => onSelect(t.minQty)}
              data-umami-event="volume_tier_click"
              data-umami-event-qty={t.minQty}
              className={`rounded-lg border px-1.5 py-1.5 text-center transition ${
                active
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-emerald-200 bg-background text-foreground hover:border-emerald-400 dark:border-emerald-900"
              }`}
            >
              <span className="block text-[11px] font-bold">{t.minQty}+ pz</span>
              <span className={`block text-[10px] ${active ? "text-white/90" : "text-emerald-700 dark:text-emerald-300"}`}>
                −{t.percent}%
              </span>
              <span className={`block text-[10px] tabular-nums ${active ? "text-white/90" : "text-muted"}`}>
                {format(volumeUnitPrice(unitPrice, t.minQty, printSurcharge))}
              </span>
            </button>
          );
        })}
      </div>
      {current && saving > 0 && (
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          Sconto quantità −{current.percent}% applicato: risparmi {format(saving)}
        </p>
      )}
      {next && (!max || next.minQty <= max) && (
        <button
          type="button"
          onClick={() => onSelect(next.minQty)}
          data-umami-event="volume_tier_nudge"
          className="w-full text-left text-xs text-foreground hover:underline"
        >
          Aggiungi altri <strong>{next.minQty - quantity} pz</strong> e paghi{" "}
          <strong className="text-emerald-700 dark:text-emerald-300">
            {format(volumeUnitPrice(unitPrice, next.minQty, printSurcharge))}/pz
          </strong>{" "}
          (−{next.percent}%) →
        </button>
      )}
    </div>
  );
}
