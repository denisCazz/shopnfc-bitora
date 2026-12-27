import assert from "node:assert/strict";
import test from "node:test";
import { freeShippingQuantity, orderBreakdown } from "../lib/volume-pricing";

const card = { goodsUnit: 2.19, printSurcharge: 0.8, volumeEligible: true };

test("10 tessere stampate: merce, stampa e spedizione sommano al totale", () => {
  const o = orderBreakdown({ ...card, quantity: 10, shippingFrom: 18.3 });
  assert.equal(o.goods, 21.9);
  assert.equal(o.print, 8);
  assert.equal(o.subtotal, 29.9);
  assert.equal(o.total, 48.2);
  assert.equal(o.perPiece, 4.82);
});

test("50 tessere: sconto solo sulla merce e spedizione gratuita", () => {
  const o = orderBreakdown({ ...card, quantity: 50, shippingFrom: 18.3 });
  assert.equal(o.unit, 2.88);
  assert.equal(o.print, 40);
  assert.equal(o.goods, 104);
  assert.equal(o.shipping, 0);
  assert.equal(o.total, 144);
});

test("rivenditore: nessuno sconto quantità", () => {
  assert.equal(orderBreakdown({ ...card, volumeEligible: false, quantity: 100, shippingFrom: 18.3 }).unit, 2.99);
});

test("quantità minima per la spedizione gratuita", () => {
  assert.equal(freeShippingQuantity({ ...card, minQuantity: 10 }), 34);
  assert.equal(freeShippingQuantity({ ...card, minQuantity: 10, maxQuantity: 20 }), null);
  assert.equal(freeShippingQuantity({ goodsUnit: 151.3, minQuantity: 1, volumeEligible: false }), 1);
});
