import GuideText from "@/components/guides/GuideText";

/**
 * Tabella delle guide. Sotto i 640 px ogni riga diventa un blocco con l'intestazione
 * accanto al valore: i ruoli espliciti la lasciano leggibile come tabella agli screen reader.
 */
export default function GuideTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <table role="table" className="my-6 w-full border-collapse text-left text-[15px] max-sm:mt-1 max-sm:block">
      <caption role="caption" className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="max-sm:sr-only">
        <tr role="row" className="border-b-2 border-foreground">
          {head.map((cell, i) => (
            <th key={i} role="columnheader" scope="col" className="py-2.5 pr-5 align-bottom font-bold text-foreground">
              {cell || <span className="sr-only">Aspetto</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-sm:block">
        {rows.map((row) => (
          <tr key={row[0]} role="row" className="border-b border-border align-top max-sm:block max-sm:py-4">
            {row.map((cell, i) =>
              i === 0 ? (
                <th key={i} role="rowheader" scope="row" className="py-3 pr-5 font-semibold text-foreground max-sm:block max-sm:py-0 max-sm:text-base">
                  <GuideText text={cell} />
                </th>
              ) : (
                <td key={i} role="cell" className="py-3 pr-5 text-foreground max-sm:mt-1.5 max-sm:block max-sm:py-0 max-sm:pr-0">
                  {head.length > 2 && (
                    <span aria-hidden className="text-muted sm:hidden">{head[i]}: </span>
                  )}
                  <GuideText text={cell} />
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
