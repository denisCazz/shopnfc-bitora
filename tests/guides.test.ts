import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { GUIDES, guideLinksForCategory, guideLinksForUseCase, parseGuideText } from "../lib/guides";
import { absoluteUrl, articleJsonLd, buildPageMetadata } from "../lib/seo";
import { META_DESCRIPTION_MAX } from "../lib/product-seo";
import { CHIP_SEO, getCategorySeo } from "../lib/seo-content";
import { USE_CASES } from "../lib/use-cases";

const seed = readFileSync("scripts/seed-catalog.ts", "utf8");
const productExists = (slug: string) => seed.includes(`slug: "${slug}"`);

const textsOf = (guide: (typeof GUIDES)[number]): string[] =>
  guide.sections.flatMap((s) =>
    s.blocks.flatMap((b) => {
      if (b.type === "p") return [b.text];
      if (b.type === "table") return [...b.head, ...b.rows.flat()];
      if (b.type === "figure") return [b.caption];
      return b.items;
    }),
  );

function routeExists(href: string): boolean {
  const [, section, slug] = href.split("/");
  if (section === "guide") return !slug || GUIDES.some((g) => g.slug === slug);
  if (section === "soluzioni") return USE_CASES.some((u) => u.slug === slug);
  if (section === "chip") return slug in CHIP_SEO;
  if (section === "categories") return Boolean(getCategorySeo(slug));
  if (section === "products") return productExists(slug);
  return false;
}

test("indirizzi, titoli e sezioni sono unici", () => {
  for (const key of ["slug", "label", "metaTitle", "metaDescription", "h1"] as const) {
    assert.equal(new Set(GUIDES.map((g) => g[key])).size, GUIDES.length, key);
  }
  for (const g of GUIDES) {
    const ids = g.sections.map((s) => s.id);
    assert.equal(new Set([...ids, "domande", "prodotti", "contatti"]).size, ids.length + 3, g.slug);
  }
});

test("titolo e descrizione stanno nei risultati di ricerca", () => {
  for (const g of GUIDES) {
    const meta = buildPageMetadata({ title: g.metaTitle, description: g.metaDescription, path: `/guide/${g.slug}` });
    const title = (meta.title as { absolute: string }).absolute;
    assert.ok(title.length <= 60, `${g.slug}: titolo di ${title.length} caratteri`);
    assert.ok(g.metaDescription.length >= 110, `${g.slug}: descrizione di ${g.metaDescription.length} caratteri`);
    assert.ok(g.metaDescription.length <= META_DESCRIPTION_MAX, `${g.slug}: descrizione di ${g.metaDescription.length} caratteri`);
  }
});

test("ogni collegamento porta a una pagina che esiste", () => {
  for (const g of GUIDES) {
    const links = textsOf(g).flatMap(parseGuideText).filter((p) => typeof p !== "string");
    assert.ok(links.length > 0, g.slug);
    for (const link of links) assert.ok(routeExists(link.href), `${g.slug}: ${link.href}`);
    for (const slug of g.productSlugs) assert.ok(productExists(slug), `${g.slug}: ${slug}`);
    for (const slug of g.useCases) assert.ok(routeExists(`/soluzioni/${slug}`), `${g.slug}: ${slug}`);
    for (const slug of g.categories) assert.ok(routeExists(`/categories/${slug}`), `${g.slug}: ${slug}`);
    assert.ok(existsSync(`public${g.image}`), g.image);
  }
});

test("i testi non lasciano segni di formattazione in pagina", () => {
  for (const g of GUIDES) {
    // Risposte, FAQ e didascalie vengono stampate così come sono, anche nei dati strutturati.
    const plain = [g.answer, ...g.faq.flatMap((f) => [f.question, f.answer]), ...g.sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "figure" ? [b.caption] : [])))];
    for (const text of plain) assert.doesNotMatch(text, /\]\(|\*\*/, g.slug);
    const strings = textsOf(g).flatMap(parseGuideText).map((p) => (typeof p === "string" ? p : p.label));
    for (const text of strings) assert.doesNotMatch(text, /\]\(|\*\*/, g.slug);
  }
});

test("parseGuideText separa testo e link", () => {
  assert.deepEqual(parseGuideText("Vedi la [guida](/guide) e basta."), ["Vedi la ", { label: "guida", href: "/guide" }, " e basta."]);
  assert.deepEqual(parseGuideText("Solo testo"), ["Solo testo"]);
});

test("le righe delle tabelle hanno tante celle quante le intestazioni", () => {
  for (const g of GUIDES)
    for (const b of g.sections.flatMap((s) => s.blocks))
      if (b.type === "table") for (const row of b.rows) assert.equal(row.length, b.head.length, `${g.slug}: ${row[0]}`);
});

test("ogni pagina per uso rimanda ad almeno una guida", () => {
  for (const u of USE_CASES) assert.ok(guideLinksForUseCase(u.slug).length > 0, u.slug);
  assert.ok(guideLinksForCategory("tag-schermati").some((l) => l.href === "/guide/tag-nfc-su-metallo"));
});

/** Byte occupati da un link scritto in un tag NFC Forum Type 2. */
function ndefUrlBytes(url: string): number {
  const payload = 1 + url.replace(/^https:\/\//, "").length; // il prefisso https:// diventa un solo byte
  const record = (payload < 256 ? 4 : 7) + payload;
  return (record < 255 ? 2 : 4) + record + 1; // intestazione TLV e terminatore
}

test("i limiti di memoria citati nelle guide sono giusti", () => {
  const url = (length: number) => "https://".padEnd(length, "x");
  assert.ok(ndefUrlBytes(url(40)) <= 48, "un link da 40 caratteri entra in un NTAG210μ");
  assert.ok(ndefUrlBytes(url(40)) <= 40, "la figura disegna il link da 40 caratteri in 40 byte");
  assert.ok(ndefUrlBytes(url(130)) <= 144, "un link da 130 caratteri entra in un NTAG213");
  assert.ok(ndefUrlBytes(url(150)) > 144, "un link da 150 caratteri non entra in un NTAG213");
});

test("i dati strutturati dell'articolo riportano date e fonti", () => {
  const [g] = GUIDES;
  const data = articleJsonLd({ headline: g.h1, description: g.metaDescription, path: `/guide/${g.slug}`, image: g.image, publishedAt: g.publishedAt, updatedAt: g.updatedAt, sources: g.sources });
  assert.equal(data.datePublished, g.publishedAt);
  assert.equal(data.citation.length, g.sources.length);
  assert.equal(data.image, absoluteUrl(g.image));
  for (const guide of GUIDES) {
    assert.match(guide.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(guide.updatedAt >= guide.publishedAt, guide.slug);
    assert.ok(guide.sources.length > 0, guide.slug);
  }
});
