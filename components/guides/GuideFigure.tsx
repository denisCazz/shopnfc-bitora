import type { GuideFigure as FigureKind } from "@/lib/guides";

/** Link d'esempio: 40 caratteri occupano al massimo 40 byte. */
const LINK_BYTES = 40;
const CHIPS = [
  { name: "NTAG210μ", bytes: 48 },
  { name: "NTAG213", bytes: 144 },
  { name: "NTAG216", bytes: 888 },
];
const MAX_BYTES = Math.max(...CHIPS.map((c) => c.bytes));

function ChipMemory() {
  return (
    <div className="space-y-4">
      {CHIPS.map((chip) => (
        <div key={chip.name}>
          <p className="flex justify-between gap-4 text-sm">
            <span className="font-semibold text-foreground">{chip.name}</span>
            <span className="text-muted tabular-nums">{chip.bytes} byte</span>
          </p>
          <div
            className="mt-1.5 flex h-7 overflow-hidden rounded-sm bg-foreground/20"
            style={{ width: `${(chip.bytes / MAX_BYTES) * 100}%` }}
          >
            <span className="block h-full bg-signal" style={{ width: `${(LINK_BYTES / chip.bytes) * 100}%` }} />
          </div>
        </div>
      ))}
      <p className="flex items-center gap-2 text-sm text-muted">
        <span className="h-3.5 w-3.5 shrink-0 rounded-sm bg-signal" aria-hidden />
        Spazio occupato da un link di 40 caratteri
      </p>
    </div>
  );
}

function MetalPanel({ shielded }: { shielded: boolean }) {
  const tagY = shielded ? 118 : 130;
  return (
    <div>
      <svg
        viewBox="0 0 320 190"
        role="img"
        aria-label={
          shielded
            ? "Tag schermato: la ferrite sta tra tag e metallo e il campo del telefono raggiunge il chip"
            : "Tag normale: il campo del telefono si perde nel metallo e il chip non risponde"
        }
        className="w-full"
      >
        {/* telefono */}
        <rect x="70" y="14" width="180" height="22" rx="8" className="fill-foreground" />
        {/* campo magnetico */}
        <g fill="none" strokeWidth="2.5" strokeLinecap="round" className={shielded ? "stroke-accent" : "stroke-muted"} strokeDasharray={shielded ? undefined : "3 8"}>
          {shielded ? (
            <>
              <path d="M112 44 C 84 70, 84 104, 112 126 L 208 126 C 236 104, 236 70, 208 44" />
              <path d="M134 44 C 116 68, 116 98, 134 126" />
              <path d="M186 44 C 204 68, 204 98, 186 126" />
            </>
          ) : (
            <>
              <path d="M112 44 C 90 74, 92 112, 104 158" />
              <path d="M140 44 C 132 74, 132 112, 136 158" />
              <path d="M180 44 C 188 74, 188 112, 184 158" />
              <path d="M208 44 C 230 74, 228 112, 216 158" />
            </>
          )}
        </g>
        {/* tag */}
        <rect x="100" y={tagY} width="120" height="7" rx="2" className="fill-signal stroke-foreground" strokeWidth="1.5" />
        {shielded && <rect x="100" y="125" width="120" height="12" className="fill-foreground" />}
        {/* metallo */}
        <rect x="20" y="137" width="280" height="30" className="fill-foreground/25" />
        <g fontSize="13" className="fill-foreground">
          <text x="258" y="30">telefono</text>
          <text x="228" y={tagY + 2}>tag</text>
          {shielded && <text x="228" y="135">ferrite</text>}
          <text x="28" y="184">metallo</text>
        </g>
      </svg>
      <p className="mt-1 font-semibold text-foreground">{shielded ? "Tag schermato: si legge" : "Tag normale: non si legge"}</p>
    </div>
  );
}

function PhoneBack({ kind }: { kind: "iphone" | "android" }) {
  const iphone = kind === "iphone";
  return (
    <div className="text-center">
      <svg
        viewBox="0 0 130 230"
        role="img"
        aria-label={iphone ? "Retro di un iPhone: la zona da avvicinare è in alto" : "Retro di un telefono Android: la zona da avvicinare è di solito al centro"}
        className="mx-auto h-56"
      >
        <rect x="10" y="6" width="110" height="218" rx="18" strokeWidth="3" className="fill-background stroke-foreground" />
        {iphone ? (
          <rect x="16" y="12" width="98" height="46" rx="13" className="fill-signal" />
        ) : (
          <circle cx="65" cy="112" r="35" className="fill-signal" />
        )}
        <g className={iphone ? "fill-ink" : "fill-foreground"}>
          {iphone ? (
            <>
              <circle cx="33" cy="29" r="7" />
              <circle cx="33" cy="47" r="7" />
            </>
          ) : (
            <>
              <circle cx="32" cy="28" r="7" />
              <circle cx="51" cy="28" r="7" />
            </>
          )}
        </g>
      </svg>
      <p className="mt-2 font-semibold text-foreground">{iphone ? "iPhone: in alto" : "Android: di solito al centro"}</p>
    </div>
  );
}

const FIGURES: Record<FigureKind, () => React.ReactNode> = {
  "memoria-chip": ChipMemory,
  "tag-su-metallo": () => (
    <div className="grid gap-8 sm:grid-cols-2">
      <MetalPanel shielded={false} />
      <MetalPanel shielded />
    </div>
  ),
  "punto-lettura": () => (
    <div className="mx-auto grid max-w-md grid-cols-2 gap-6">
      <PhoneBack kind="iphone" />
      <PhoneBack kind="android" />
    </div>
  ),
};

export default function GuideFigure({ figure, caption }: { figure: FigureKind; caption: string }) {
  const Figure = FIGURES[figure];
  return (
    <figure className="my-7">
      <Figure />
      <figcaption className="mt-4 text-sm text-muted">{caption}</figcaption>
    </figure>
  );
}
