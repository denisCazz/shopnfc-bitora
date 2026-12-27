"use client";

export type NfcMode = "virgin" | "programmed";

/** Chip vergini o già programmati: la programmazione è compresa nel prezzo in entrambi i casi. */
export default function NfcProgrammingChoice({
  mode,
  payload,
  onMode,
  onPayload,
  feminine = false,
}: {
  mode: NfcMode;
  payload: string;
  onMode: (m: NfcMode) => void;
  onPayload: (v: string) => void;
  /** "Card vergini / programmate" invece di "Chip vergini / programmati". */
  feminine?: boolean;
}) {
  const options: { value: NfcMode; label: string; hint: string }[] = [
    { value: "virgin", label: feminine ? "Card vergini" : "Chip vergini", hint: feminine ? "Le programmi tu" : "Li programmi tu" },
    { value: "programmed", label: feminine ? "Già programmate" : "Già programmati", hint: "Link, vCard o testo" },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const active = mode === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onMode(o.value)}
              className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                active ? "border-accent bg-accent-soft" : "border-border hover:border-border-hover"
              }`}
            >
              <span className="block text-sm font-semibold text-foreground">{o.label}</span>
              <span className="block text-xs text-muted">{o.hint}</span>
            </button>
          );
        })}
      </div>
      {mode === "programmed" && (
        <label className="mt-3 block text-sm">
          <span className="font-semibold text-foreground">Cosa deve aprire?</span>
          <input
            type="text"
            value={payload}
            onChange={(e) => onPayload(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted"
          />
          <span className="mt-1 block text-xs text-muted">
            Link, vCard o testo. Se ogni pezzo ha un link diverso, lascia vuoto e inviaci un file CSV dopo l&apos;ordine.
          </span>
        </label>
      )}
    </div>
  );
}
