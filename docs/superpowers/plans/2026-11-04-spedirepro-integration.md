# SpedirePRO Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate SpedirePRO by Alsendo into Shop NFC Bitora with webhook event synchronization (`/api/webhooks/spedirepro` and `/api/webhook`), API shipment creation, live courier quote comparison, label PDF download, and Admin configuration UI.

**Architecture:** A pure TypeScript module (`lib/spedirepro.ts`) handles payload normalization, status/carrier mapping, and HTTP calls to `https://www.spedirepro.com/public-api/v1` while persisting settings and webhook logs in `app_settings` (`key = "spedirepro"` and `key = "spedirepro_webhook_logs"`). Next.js Route Handlers at `/api/webhooks/spedirepro` and `/api/webhook` answer SpedirePRO's connection check and process incoming tracking/label events by updating `orders`, `order_tracking_meta_map`, and `custom_trackings_list` (triggering customer status emails). Admin Server Actions (`app/admin/actions/spedirepro.ts`) and UI components in `/admin/spedizioni` and `/admin/tracking` allow configuring the API key, viewing webhook URLs, comparing courier quotes, creating shipments, and downloading PDF labels.

**Tech Stack:** Next.js 16 (App Router, Server Actions, Route Handlers), TypeScript 5, Drizzle ORM (PostgreSQL `app_settings` & `orders`), React 19, Tailwind CSS 4, Node.js `node:test` + `node:assert/strict`.

## Global Constraints

- Base URL for SpedirePRO public API: `https://www.spedirepro.com/public-api/v1` (overridable via `SPEDIREPRO_API_BASE_URL`).
- API authentication supports `Authorization: Bearer <token>` and `X-Api-Key: <token>`.
- SpedirePRO connection check (`POST /api/bridges/api/check-connection` from SpedirePRO wizard) must always receive HTTP `200 OK` with JSON `{ status: "ok", error: 0, data: [] }` on both `/api/webhooks/spedirepro` and `/api/webhook`.
- Never expose `apiKey` or `webhookSecret` to public client pages; only Admin Server Actions (`role === "admin"`) may read/write SpedirePRO configuration or invoke SpedirePRO API endpoints.
- Default sender prefill uses `SITE` constants from `lib/site.ts` (*Bitora di Denis Cazzulo, Carmagnola, 10022, TO, IT, info@bitora.it, +393514979670*).

---

### Task 1: Core SpedirePRO Types, Mappers, Webhook Payload Parser & API Client (`lib/spedirepro.ts` & `lib/tracking.ts`)

**Files:**
- Modify: `lib/tracking.ts:50-100`
- Create: `lib/spedirepro.ts`
- Test: `tests/spedirepro.test.ts`

**Interfaces:**
- Consumes: `DetailedTrackingStatus`, `CarrierCode` from `lib/tracking.ts`
- Produces:
  - `SpedireProConfig`, `SpedireProSender`, `SpedireProPackage`, `SpedireProQuote`, `SpedireProShipmentResult`, `SpedireProWebhookPayload`, `NormalizedSpedireProWebhook`, `SpedireProWebhookLogEntry`
  - `DEFAULT_SPEDIREPRO_CONFIG`
  - `mapSpedireProStatusToDetailed(rawStatus?: string | null, exceptionCode?: string | null): DetailedTrackingStatus | null`
  - `mapSpedireProCourierToCarrierCode(rawCourier?: string | null): CarrierCode`
  - `parseSpedireProWebhookPayload(body: unknown): NormalizedSpedireProWebhook`
  - `extractOrderLookupCandidates(parsed: NormalizedSpedireProWebhook): string[]`
  - `SpedireProClient` class & helpers (`verifySpedireProAccount`, `fetchSpedireProQuotes`, `createSpedireProLabel`, `fetchSpedireProLabelUrl`, `fetchSpedireProShipment`)

- [ ] **Step 1: Write the failing test in `tests/spedirepro.test.ts`**

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/spedirepro.test.ts`
Expected: FAIL with module `../lib/spedirepro` not found.

- [ ] **Step 3: Update `lib/tracking.ts` and implement `lib/spedirepro.ts`**

Update `OrderTrackingMeta` and `CustomTrackingRecord` in `lib/tracking.ts` to include optional SpedirePRO fields (`spedireProReference`, `spedireProCourier`, `spedireProLabelUrl`, `spedireProStatus`), and create `lib/spedirepro.ts` with full types, status/carrier mappers, webhook payload parser, and `SpedireProClient` HTTP methods.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/spedirepro.test.ts`
Expected: PASS (3/3 tests passing).

- [ ] **Step 5: Commit**

```powershell
git add lib/tracking.ts lib/spedirepro.ts tests/spedirepro.test.ts; git commit -m "feat(spedirepro): add core API client, status mappers, and webhook parser"
```

---

### Task 2: Database Settings, Webhook Event Processor & Next.js Webhook Routes (`lib/spedirepro-server.ts`, `/api/webhooks/spedirepro`, `/api/webhook`)

**Files:**
- Create: `lib/spedirepro-server.ts`
- Create: `app/api/webhooks/spedirepro/route.ts`
- Create: `app/api/webhook/route.ts`

**Interfaces:**
- Consumes: `lib/spedirepro.ts`, `lib/tracking-server.ts`, `lib/email.ts`, `db/schema.ts`
- Produces:
  - `getSpedireProConfig(): Promise<SpedireProConfig>`
  - `saveSpedireProConfig(config: SpedireProConfig): Promise<void>`
  - `getSpedireProWebhookLogs(): Promise<SpedireProWebhookLogEntry[]>`
  - `processSpedireProWebhook(rawBody: unknown): Promise<{ ok: boolean; matched: boolean; targetType?: "website" | "custom"; targetId?: string; status?: string; trackingNumber?: string | null }>`
  - Next.js `GET`, `HEAD`, `OPTIONS`, `POST` handlers at `/api/webhooks/spedirepro` and `/api/webhook`

- [ ] **Step 1: Implement `lib/spedirepro-server.ts`**

Create `lib/spedirepro-server.ts` to load/save `SpedireProConfig` from `app_settings` (`key = "spedirepro"`), maintain the last 30 webhook log entries (`key = "spedirepro_webhook_logs"`), and implement `processSpedireProWebhook(rawBody)` which matches either a `CustomTrackingRecord` or a website `orders` row, updates status/tracking/carrier/history/label, and sends the customer status email if `autoNotifyCustomer` is enabled and the fingerprint is new.

- [ ] **Step 2: Create `/api/webhooks/spedirepro/route.ts` and `/api/webhook/route.ts`**

Implement the route handlers supporting `GET`, `HEAD`, `OPTIONS`, and `POST`. When SpedirePRO's wizard tests the connection (`GET` or empty/ping `POST`), return `200 OK` with `{ status: "ok", error: 0, data: [] }`. When an event payload arrives, verify optional `secret`/`token` if configured, call `processSpedireProWebhook`, and return `200 OK`.

- [ ] **Step 3: Verify typecheck and unit tests**

Run: `npx tsc --noEmit`
Expected: PASS with zero errors.

- [ ] **Step 4: Commit**

```powershell
git add lib/spedirepro-server.ts app/api/webhooks/spedirepro/route.ts app/api/webhook/route.ts; git commit -m "feat(spedirepro): add webhook processor and /api/webhooks/spedirepro endpoints"
```

---

### Task 3: Admin Server Actions for SpedirePRO (`app/admin/actions/spedirepro.ts`)

**Files:**
- Create: `app/admin/actions/spedirepro.ts`

**Interfaces:**
- Consumes: `lib/spedirepro.ts`, `lib/spedirepro-server.ts`, `lib/auth.ts`, `lib/tracking-server.ts`, `db/schema.ts`
- Produces:
  - `getAdminSpedireProState()`
  - `saveAdminSpedireProConfig(input: Partial<SpedireProConfig>)`
  - `testAdminSpedireProConnection(overrideApiKey?: string)`
  - `getAdminSpedireProQuotes(input)`
  - `createAdminSpedireProShipment(input)`
  - `getAdminSpedireProLabelUrl(input: { reference: string; orderId?: number; customCode?: string })`
  - `syncAdminSpedireProShipment(input: { reference?: string; tracker?: string; orderId?: number; customCode?: string })`

- [ ] **Step 1: Implement `app/admin/actions/spedirepro.ts`**

Create server actions guarded by `requireAdmin()` to manage SpedirePRO configuration, test API key & wallet balance, fetch live courier quotes for an order, book a shipment on SpedirePRO (automatically saving `spedireProReference`, `carrierTrackingNumber`, `carrier`, and `spedireProLabelUrl` on the order or custom tracking), fetch PDF label URLs, and manually sync shipment status.

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`
Expected: PASS with zero errors.

- [ ] **Step 3: Commit**

```powershell
git add app/admin/actions/spedirepro.ts; git commit -m "feat(spedirepro): add admin server actions for quotes, labels, and config"
```

---

### Task 4: Admin UI Integration in `/admin/spedizioni` and `/admin/tracking`

**Files:**
- Modify: `app/admin/spedizioni/page.tsx`
- Modify: `app/admin/spedizioni/ShippingAdminClient.tsx`
- Create: `components/admin/SpedireProConfigSection.tsx`
- Create: `components/admin/SpedireProShipmentModal.tsx`
- Modify: `app/admin/tracking/TrackingAdminClient.tsx`

**Interfaces:**
- Consumes: `app/admin/actions/spedirepro.ts`
- Produces:
  - `SpedireProConfigSection`: full SpedirePRO configuration card in `/admin/spedizioni` (Webhook URL copy box matching SpedirePRO's wizard instructions, API Key input, Test Connection & Wallet Balance badge, Sender default address & default package dimensions, recent Webhook logs viewer).
  - `SpedireProShipmentModal`: interactive modal in `/admin/tracking` to prefill receiver address & package dimensions from any website order or direct customer tracking, compare live SpedirePRO courier rates, create the shipment with 1 click, download the PDF label, or sync tracking status.

- [ ] **Step 1: Create `components/admin/SpedireProConfigSection.tsx` and wire into `/admin/spedizioni`**

Build the configuration UI in `components/admin/SpedireProConfigSection.tsx` and pass initial SpedirePRO settings & webhook logs from `app/admin/spedizioni/page.tsx` into `ShippingAdminClient.tsx`.

- [ ] **Step 2: Create `components/admin/SpedireProShipmentModal.tsx` and wire into `/admin/tracking/TrackingAdminClient.tsx`**

Build the shipment creation, rate comparison, and label download modal in `components/admin/SpedireProShipmentModal.tsx`, and add the "SpedirePRO (Crea Spedizione / Etichetta PDF)" controls to both Website Order cards and Custom Tracking cards in `app/admin/tracking/TrackingAdminClient.tsx`.

- [ ] **Step 3: Run typecheck, tests, and Next.js build**

Run: `npx tsc --noEmit` and `npx tsx --test tests/spedirepro.test.ts`
Expected: PASS with zero errors.

- [ ] **Step 4: Commit**

```powershell
git add components/admin/SpedireProConfigSection.tsx components/admin/SpedireProShipmentModal.tsx app/admin/spedizioni/page.tsx app/admin/spedizioni/ShippingAdminClient.tsx app/admin/tracking/TrackingAdminClient.tsx; git commit -m "feat(spedirepro): add Admin UI for SpedirePRO config, quotes, shipment creation, and PDF labels"
```
