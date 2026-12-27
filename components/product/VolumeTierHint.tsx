"use client";

import { roundMoney } from "@/lib/pricing";
import { VOLUME_TIERS, volumeTierFor, volumeUnitPrice } from "@/lib/volume-pricing";

/**
 * Quantità consigliate con il prezzo al pezzo di ciascuna: un solo gruppo di
 * pulsanti al posto di "scelta rapida" + tabella sconti.
 * Chi chiama decide se il prodotto è idoneo (vedi isVolumeEligible).
 */
export default function VolumeTierHint({
  unitPrice,
  printSurcharge = 0,
  quantity,
  min,
  max,
  onSelect,
  format,
}: {
  /** Prezzo unitario pieno (eventuale stampa inclusa). */
  unitPrice: number;
  printSurcharge?: number;
  quantity: number;
  min: number;
  max?: number;
  onSelect: (qty: number) => void;
  format: (n: number) => string;
}) {
  const current = volumeTierFor(quantity);
  const saving = current ? roundMoney((unitPrice - volumeUnitPrice(unitPrice, quantity, printSurcharge)) * quantity) : 0;
  const options = [...new Set([min, 25, ...VOLUME_TIERS.map((t) => t.minQty)])]
    .filter((q) => q >= min && (!max || q <= max))
    .sort((a, b) => a - b)
    .slice(0, 6);
  if (options.length < 2) return null;

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((q) => {
          const active = q === quantity;
          const tier = volumeTierFor(q);
          return (
            <button
              key={q}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(q)}
              data-umami-event="volume_tier_click"
              data-umami-event-qty={q}
              className={`rounded-xl border-2 px-2 py-2 text-left transition-colors ${
                active ? "border-ink bg-signal text-ink" : "border-border bg-background text-foreground hover:border-border-hover"
              }`}
            >
              <span className="flex items-baseline justify-between gap-1">
                <span className="font-display text-lg font-extrabold leading-none tabular-nums">{q}</span>
                {tier && (
                  <span className={`text-xs font-bold ${active ? "" : "text-emerald-700 dark:text-emerald-300"}`}>−{tier.percent}%</span>
                )}
              </span>
              <span className={`mt-1 block text-xs tabular-nums ${active ? "" : "text-muted"}`}>
                {format(volumeUnitPrice(unitPrice, q, printSurcharge))}/pz
              </span>
            </button>
          );
        })}
      </div>
      {current && saving > 0 && (
        <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          Sconto quantità −{current.percent}%: risparmi {format(saving)}
        </p>
      )}
    </div>
  );
}
