import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  productImageMime,
  productImagePath,
  productImagePathFromUrl,
  productImageUrl,
} from "../lib/product-images";
import { PRIVATE_STORAGE_ROOT } from "../lib/private-storage";

test("le foto prodotto stanno sul volume, non in public/", () => {
  const file = "1767000000000-ab12cd.jpg";
  const expected = path.join(PRIVATE_STORAGE_ROOT, "products", "12", file);
  assert.equal(productImagePath(12, file), expected);
  assert.equal(productImagePathFromUrl(productImageUrl(12, file)), expected);
  assert.equal(productImageMime(file), "image/jpeg");
});

test("rifiuta percorsi non sicuri e lascia stare le foto del catalogo", () => {
  assert.equal(productImagePath(12, "../../receipts/1/1-a.png"), null);
  assert.equal(productImagePath(12, "1-a.svg"), null);
  assert.equal(productImagePath(Number("x"), "1-a.png"), null);
  assert.equal(productImagePathFromUrl("/products/kit-card-nfc.png"), null);
  assert.equal(productImagePathFromUrl("/uploads/products/../receipts/1-a.png"), null);
});
