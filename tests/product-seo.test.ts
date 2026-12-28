import assert from "node:assert/strict";
import test from "node:test";
import { META_DESCRIPTION_MAX, productBrandName, productMetaDescription } from "../lib/product-seo";
import { organizationJsonLd, productJsonLd } from "../lib/seo";

const card = {
  name: "Tessere NFC in PVC NTAG213",
  slug: "tessere-nfc-pvc-ntag213",
  sku: "CD-N213",
  categorySlug: "tessere-nfc",
  minQuantity: 10,
  description: "",
  descriptionShort: "Card CR80 85,6 × 54 mm, NTAG213, stampabili, min. 10 pz.",
  metaDescription: "Card CR80 85,6 × 54 mm, NTAG213, stampabili, min. 10 pz.",
};

test("il produttore del chip non diventa il marchio del prodotto", () => {
  for (const brand of ["NXP", " nxp ", "Fudan", "Bitora", "", null, undefined]) {
    assert.equal(productBrandName(brand), "NFC Facile");
  }
  assert.equal(productBrandName("ACS"), "ACS");
  assert.equal(productBrandName("Identiv"), "Identiv");
});

test("la frase breve viene completata senza ripetere il minimo d'ordine", () => {
  const text = productMetaDescription(card);
  assert.ok(text.startsWith(card.descriptionShort));
  assert.match(text, /Stampa a colori col tuo logo\./);
  assert.doesNotMatch(text, /minimo 10 pezzi/);
  assert.ok(text.length >= 110 && text.length <= META_DESCRIPTION_MAX, String(text.length));
});

test("un lettore non promette stampa, programmazione o minimi", () => {
  const text = productMetaDescription({
    ...card,
    name: "Lettore NFC USB ACR122U",
    slug: "lettore-nfc-usb-acr122u",
    sku: "RD-122",
    categorySlug: "lettori-nfc",
    minQuantity: 1,
    metaDescription: "Reader/writer USB per PC, programmazione e UID.",
  });
  assert.doesNotMatch(text, /logo|inclusa|minimo/i);
  assert.match(text, /un solo pezzo/);
});

test("niente sconti da 50 pezzi se il testo dichiara un minimo più alto", () => {
  const text = productMetaDescription({
    ...card,
    slug: "portachiavi-nfc-deluxe",
    categorySlug: "gadget-nfc",
    metaDescription: "Gadget contactless elegante. Minimo 500 pezzi.",
  });
  assert.doesNotMatch(text, /Sconti|minimo 10/);
});

test("un kit di prova non promette la stampa del logo", () => {
  const text = productMetaDescription({
    ...card,
    name: "Kit di Card NFC",
    slug: "kit-card-nfc",
    sku: "KIT-CARD",
    minQuantity: 1,
    metaDescription: "10 card PVC, 7 chip diversi, per testare la soluzione giusta.",
  });
  assert.doesNotMatch(text, /Stampa/);
});

test("una descrizione completa scritta in admin resta com'è", () => {
  const metaDescription = "x".repeat(120);
  assert.equal(productMetaDescription({ ...card, metaDescription }), metaDescription);
});

test("dati strutturati: lo shop è NFC Facile, Bitora è la ragione sociale", () => {
  const org = organizationJsonLd();
  assert.equal(org.name, "NFC Facile");
  assert.equal(org.legalName, "Bitora di Denis Cazzulo");
  const product = productJsonLd({
    name: card.name,
    description: card.descriptionShort,
    slug: card.slug,
    brand: "NXP",
    price: 2.19,
    minQuantity: 10,
    shippingCost: 18.3,
    inStock: true,
    chips: [{ name: "NXP NTAG213", memory: "144 byte" }],
  });
  assert.equal(product.brand.name, "NFC Facile");
  assert.equal(product.offers.price, "21.90");
  assert.equal(product.offers.seller["@id"], org["@id"]);
  assert.equal(product.additionalProperty?.[0].value, "NXP NTAG213, 144 byte");
});
