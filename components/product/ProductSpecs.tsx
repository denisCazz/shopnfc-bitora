import Link from "next/link";
import LocalizedText from "@/components/LocalizedText";

type Chip = {
  id: number;
  slug: string;
  nameIt: string;
  nameEn: string | null;
  nameFr: string | null;
  nameEs: string | null;
  memory: string | null;
  standard: string | null;
};

/** Scheda tecnica: solo dati presenti a catalogo. */
export default function ProductSpecs({
  chips,
  sku,
  minQuantity,
  isCard,
  programmable,
}: {
  chips: Chip[];
  sku?: string | null;
  minQuantity: number;
  isCard: boolean;
  programmable: boolean;
}) {
  const cleanSku = sku?.trim();
  const single = chips.length === 1 ? chips[0] : null;
  const rows: [string, React.ReactNode][] = [];

  if (chips.length > 0) {
    rows.push([
      chips.length > 1 ? "Chip compatibili" : "Chip",
      <span key="chips" className="flex flex-wrap gap-x-3 gap-y-1">
        {chips.map((c) => (
          <Link key={c.id} href={`/chip/${c.slug}`} className="font-semibold text-accent underline underline-offset-4">
            <LocalizedText it={c.nameIt} en={c.nameEn ?? undefined} fr={c.nameFr ?? undefined} es={c.nameEs ?? undefined} fallback={c.nameIt} />
          </Link>
        ))}
        <Link href="/guide/quale-chip-nfc-scegliere" className="text-muted underline underline-offset-4 hover:text-accent">
          Quale chip scegliere
        </Link>
      </span>,
    ]);
  }
  if (single?.memory) rows.push(["Memoria", single.memory]);
  if (single?.standard) rows.push(["Standard", single.standard]);
  if (isCard) rows.push(["Formato", "85,60 × 53,98 mm, come una carta di credito"]);
  if (programmable) rows.push(["Programmazione", "Inclusa: link, vCard o testo"]);
  rows.push(["Ordine minimo", minQuantity > 1 ? `${minQuantity} pezzi` : "1 pezzo"]);
  if (cleanSku && cleanSku.toLowerCase() !== "null") rows.push(["Codice", cleanSku]);

  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold text-foreground">Scheda tecnica</h2>
      <dl className="divide-y divide-border border-y border-border">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5 text-[15px]">
            <dt className="text-muted">{label}</dt>
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
