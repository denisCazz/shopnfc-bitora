import { isKitProduct, isReaderProduct } from "@/lib/min-quantity";
import { productNeedsPrintOption } from "@/lib/print-options";
import { SITE } from "@/lib/site";
import { isVolumeEligible } from "@/lib/volume-pricing";

/** Google taglia lo snippet intorno a questa lunghezza. */
export const META_DESCRIPTION_MAX = 158;
/** Da qui in su la descrizione scritta in admin è già completa e non si tocca. */
const META_DESCRIPTION_COMPLETE = 110;

/**
 * NXP e Fudan producono il chip, non la tessera o l'adesivo che vendiamo;
 * "Bitora" è la ragione sociale. In questi casi il marchio è quello dello shop.
 * I lettori (ACS, Identiv, JustID) tengono il proprio.
 */
const NOT_PRODUCT_BRANDS = new Set(["nxp", "fudan", "bitora"]);

export function productBrandName(brand?: string | null): string {
  const name = brand?.trim();
  return !name || NOT_PRODUCT_BRANDS.has(name.toLowerCase()) ? SITE.name : name;
}

type DescribedProduct = {
  name: string;
  slug: string;
  sku?: string | null;
  categorySlug: string;
  minQuantity: number;
  description: string;
  descriptionShort: string;
  metaDescription?: string | null;
};

/**
 * Descrizione per i risultati di ricerca. Se quella in archivio è solo la frase
 * breve, la completa con ciò che vale davvero per quel prodotto.
 */
export function productMetaDescription(p: DescribedProduct): string {
  const base =
    p.metaDescription?.trim() || p.descriptionShort.trim() || p.description.trim() || `${p.name} su ${SITE.name}.`;
  if (base.length >= META_DESCRIPTION_COMPLETE) return base;

  const mentions = (re: RegExp) => re.test(`${p.name} ${base}`);
  const programmable = !isReaderProduct(p) && !mentions(/programmazione/i);
  // Un minimo alto scritto nel testo (es. "Minimo 500 pezzi") rende fuorviante "Sconti da 50 pezzi"
  const statedMinimum = Number(base.match(/\bmin(?:imo|\.)\s*(\d+)/i)?.[1] ?? 0);
  const minimum = p.minQuantity > 1 && !mentions(/\bmin(imo|\.)/i) ? `minimo ${p.minQuantity} pezzi` : "";

  // Per ogni voce si usa la prima variante che ci sta; altrimenti si salta.
  const extras: string[][] = [
    productNeedsPrintOption(p) && !isKitProduct(p) ? ["Stampa a colori col tuo logo."] : [],
    programmable
      ? [minimum ? `Programmazione inclusa, ${minimum}.` : "Programmazione inclusa."]
      : [minimum ? `Ordine ${minimum}.` : ""],
    isReaderProduct(p) ? ["Acquistabile anche in un solo pezzo."] : [],
    isVolumeEligible(p.minQuantity, false) && statedMinimum < 50 ? ["Sconti da 50 pezzi."] : [],
    ["Spedizione in tutta Italia o ritiro a Carmagnola (Torino).", "Spedizione in tutta Italia."],
  ];

  return extras.reduce(
    (text, variants) => {
      const fit = variants.find((v) => v && text.length + 1 + v.length <= META_DESCRIPTION_MAX);
      return fit ? `${text} ${fit}` : text;
    },
    /[.!?]$/.test(base) ? base : `${base}.`
  );
}
