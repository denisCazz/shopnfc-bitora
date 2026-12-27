"use client";

import { useLocale } from "@/lib/locale-context";
import type { Locale } from "@/lib/i18n";

const TAP: Record<Locale, string> = {
  it: "Avvicina il telefono",
  en: "Tap your phone here",
  fr: "Approchez le téléphone",
  es: "Acerca el teléfono",
};

export function cardSurface(slug: string): React.CSSProperties {
  if (slug.includes("bambu")) {
    return {
      backgroundColor: "#d9a55f",
      backgroundImage:
        "repeating-linear-gradient(2deg, rgba(120,72,20,.16) 0 1px, transparent 1px 7px), repeating-linear-gradient(1deg, rgba(255,235,200,.22) 0 2px, transparent 2px 19px)",
    };
  }
  return { backgroundColor: slug.includes("bio") ? "#f1ecdf" : "#ffffff" };
}

/** Corpo del testo in % della larghezza tessera: i nomi lunghi vanno su due righe e rimpiccioliscono. */
function nameSize(name: string): number {
  const longestWord = Math.max(...name.split(/\s+/).map((w) => w.length));
  const perLine = name.length > 11 ? Math.max(longestWord, Math.ceil(name.length / 2) + 1) : name.length;
  return Math.min(14, 118 / Math.max(perLine, 1));
}

/** Tessera di esempio in formato reale (85,6 × 54 mm) con il nome dell'attività. */
export default function PrintedCard({
  name,
  slug = "",
  className = "",
}: {
  name: string;
  slug?: string;
  className?: string;
}) {
  const { locale } = useLocale();

  return (
    <div
      className={`@container relative aspect-[85.6/54] overflow-hidden rounded-[4%/6.3%] text-left text-ink shadow-[0_10px_28px_rgba(22,32,58,0.28)] ${className}`}
      style={cardSurface(slug)}
    >
      {/* Le spire dell'antenna, come nel marchio */}
      <span className="absolute -right-[17%] top-1/2 aspect-square w-[52%] -translate-y-1/2 rounded-full bg-ink">
        <span className="absolute inset-[13%] rounded-full border-[1.1cqw] border-signal" />
        <span className="absolute inset-[27%] rounded-full border-[1.1cqw] border-signal" />
        <span className="absolute inset-[41%] rounded-full bg-signal" />
      </span>
      <span className="absolute inset-y-0 left-[7%] flex w-[56%] flex-col justify-between py-[7%]">
        <span
          className="font-display font-extrabold leading-[0.98] tracking-[-0.02em] [overflow-wrap:anywhere]"
          style={{ fontSize: `${nameSize(name)}cqw` }}
        >
          {name}
        </span>
        <span className="text-[4.4cqw] font-semibold leading-tight">{TAP[locale]}</span>
      </span>
    </div>
  );
}
