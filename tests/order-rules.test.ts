import test from "node:test";
import assert from "node:assert/strict";
import { minQuantityForProduct } from "../lib/min-quantity";
import { minOrderTotal } from "../lib/volume-pricing";
import { USE_CASES } from "../lib/use-cases";

test("i lettori si comprano singolarmente, i tag a lotti", () => {
  assert.equal(minQuantityForProduct(10, { slug: "lettore-nfc-usb-acr122u" }), 1);
  assert.equal(minQuantityForProduct(10, { sku: "RD-U3700" }), 1);
  assert.equal(minQuantityForProduct(10, { slug: "kit-card-nfc" }), 1);
  assert.equal(minQuantityForProduct(10, { slug: "tag-nfc-ntag213-22mm", sku: "ST-N213-22" }), 10);
});

test("il totale del lotto minimo applica lo sconto quantità", () => {
  assert.equal(minOrderTotal(2.32, 10), 23.2);
  assert.equal(minOrderTotal(71.82, 1), 71.82);
  assert.equal(minOrderTotal(4, 500), 1600); // -20% da 500 pz
});

test("pagine per uso: slug unici e testi SEO della lunghezza giusta", () => {
  assert.equal(new Set(USE_CASES.map((u) => u.slug)).size, USE_CASES.length);
  for (const u of USE_CASES) {
    assert.ok(u.metaDescription.length <= 170, `${u.slug}: description ${u.metaDescription.length}`);
    assert.ok(u.productSlugs.length >= 4, u.slug);
  }
});
