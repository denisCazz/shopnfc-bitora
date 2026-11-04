import test from "node:test";
import assert from "node:assert/strict";
import {
  mapSpedireProStatusToDetailed,
  mapSpedireProCourierToCarrierCode,
  parseSpedireProWebhookPayload,
  extractOrderLookupCandidates,
} from "../lib/spedirepro";

test("mapSpedireProStatusToDetailed maps SpedirePRO statuses and exception codes accurately", () => {
  assert.equal(mapSpedireProStatusToDetailed("created"), "ready_to_ship");
  assert.equal(mapSpedireProStatusToDetailed("elaborazione"), "ready_to_ship");
  assert.equal(mapSpedireProStatusToDetailed("shipped"), "shipped");
  assert.equal(mapSpedireProStatusToDetailed("partita"), "shipped");
  assert.equal(mapSpedireProStatusToDetailed("in_transit"), "in_transit");
  assert.equal(mapSpedireProStatusToDetailed("in transito"), "in_transit");
  assert.equal(mapSpedireProStatusToDetailed("out_for_delivery"), "out_for_delivery");
  assert.equal(mapSpedireProStatusToDetailed("in consegna"), "out_for_delivery");
  assert.equal(mapSpedireProStatusToDetailed("delivered"), "delivered");
  assert.equal(mapSpedireProStatusToDetailed("consegnata"), "delivered");
  assert.equal(mapSpedireProStatusToDetailed("E"), "exception");
  assert.equal(mapSpedireProStatusToDetailed("giacenza"), "exception");
  assert.equal(mapSpedireProStatusToDetailed("in_transit", "ERR_ADDR"), "exception");
  assert.equal(mapSpedireProStatusToDetailed("cancelled"), "cancelled");
});

test("mapSpedireProCourierToCarrierCode maps courier names and aliases", () => {
  assert.equal(mapSpedireProCourierToCarrierCode("BRT_IT"), "brt");
  assert.equal(mapSpedireProCourierToCarrierCode("Poste Delivery Business / SDA"), "sda");
  assert.equal(mapSpedireProCourierToCarrierCode("Crono Express"), "poste");
  assert.equal(mapSpedireProCourierToCarrierCode("UPS Standard"), "ups");
  assert.equal(mapSpedireProCourierToCarrierCode("DHL Express"), "dhl");
  assert.equal(mapSpedireProCourierToCarrierCode("GLS Nazionale"), "gls");
  assert.equal(mapSpedireProCourierToCarrierCode("TNT"), "tnt");
  assert.equal(mapSpedireProCourierToCarrierCode("FedEx"), "fedex");
  assert.equal(mapSpedireProCourierToCarrierCode("InPost Locker"), "inpost");
  assert.equal(mapSpedireProCourierToCarrierCode(null), "auto");
});

test("parseSpedireProWebhookPayload handles ping/check-connection and shipment events", () => {
  const ping = parseSpedireProWebhookPayload({});
  assert.equal(ping.isPing, true);

  const event = parseSpedireProWebhookPayload({
    reference: "SP-998877",
    merchant_reference: "15/A",
    order_reference: "ORD-15",
    tracker: "1Z999AA10123456784",
    courier: "UPS_STD",
    status: "in_transit",
    description: "Pacco in transito presso hub di Milano",
    label_url: "https://www.spedirepro.com/labels/SP-998877.pdf",
  });

  assert.equal(event.isPing, false);
  assert.equal(event.shipmentReference, "SP-998877");
  assert.equal(event.merchantReference, "15/A");
  assert.equal(event.orderReference, "ORD-15");
  assert.equal(event.trackingNumber, "1Z999AA10123456784");
  assert.equal(event.carrierCode, "ups");
  assert.equal(event.detailedStatus, "in_transit");
  assert.equal(event.labelUrl, "https://www.spedirepro.com/labels/SP-998877.pdf");

  const candidates = extractOrderLookupCandidates(event);
  assert.ok(candidates.includes("15/A"));
  assert.ok(candidates.includes("ORD-15"));
  assert.ok(candidates.includes("SP-998877"));
  assert.ok(candidates.includes("1Z999AA10123456784"));
});
