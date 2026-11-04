/**
 * Integrazione SpedirePRO by Alsendo — Shop NFC Bitora
 *
 * Gestisce:
 * 1) Tipi di configurazione (API Key, Webhook Secret, Mittente predefinito Bitora, Dimensioni collo standard).
 * 2) Mapping stati e corrieri SpedirePRO -> DetailedTrackingStatus e CarrierCode.
 * 3) Parsing resiliente dei payload Webhook SpedirePRO (incluso il check-connection iniziale del wizard).
 * 4) Client HTTP per le API pubbliche SpedirePRO (`https://www.spedirepro.com/public-api/v1`).
 */

import { SITE } from "./site";
import {
  type CarrierCode,
  type DetailedTrackingStatus,
  detectCarrierFromNumber,
} from "./tracking";

export const SPEDIREPRO_DEFAULT_BASE_URL =
  process.env.SPEDIREPRO_API_BASE_URL || "https://www.spedirepro.com/public-api/v1";

export interface SpedireProAddress {
  name: string;
  company?: string;
  street: string;
  city: string;
  postcode: string;
  province: string;
  country: string;
  phone: string;
  email: string;
}

export interface SpedireProPackage {
  width: number;  // cm
  height: number; // cm
  depth: number;  // cm
  weight: number; // kg
}

export interface SpedireProConfig {
  enabled: boolean;
  apiKey: string;
  webhookSecret: string;
  autoNotifyCustomer: boolean;
  sender: SpedireProAddress;
  defaultPackage: SpedireProPackage;
}

export const DEFAULT_SPEDIREPRO_CONFIG: SpedireProConfig = {
  enabled: true,
  apiKey: process.env.SPEDIREPRO_API_KEY || "",
  webhookSecret: process.env.SPEDIREPRO_WEBHOOK_SECRET || "",
  autoNotifyCustomer: true,
  sender: {
    name: SITE.legalName,
    company: SITE.shortName,
    street: "Via Torino 1",
    city: "Carmagnola",
    postcode: "10022",
    province: "TO",
    country: "IT",
    phone: SITE.phoneTel,
    email: SITE.email,
  },
  defaultPackage: {
    width: 20,
    height: 15,
    depth: 5,
    weight: 0.5,
  },
};

export interface SpedireProCourierQuote {
  alias: string;
  courierName: string;
  serviceName?: string;
  price: number;
  currency: string;
  deliveryDays?: string | null;
  logo?: string | null;
  raw?: Record<string, unknown>;
}

export interface SpedireProShipmentResponse {
  ok: boolean;
  reference?: string | null;
  trackingNumber?: string | null;
  courier?: string | null;
  status?: string | null;
  price?: number | null;
  labelUrl?: string | null;
  error?: string;
  raw?: unknown;
}

export interface NormalizedSpedireProWebhook {
  isPing: boolean;
  shipmentReference: string | null;
  merchantReference: string | null;
  orderReference: string | null;
  trackingNumber: string | null;
  rawCourier: string | null;
  carrierCode: CarrierCode;
  rawStatus: string | null;
  exceptionCode: string | null;
  detailedStatus: DetailedTrackingStatus | null;
  labelUrl: string | null;
  description: string | null;
  location: string | null;
  timestamp: string;
  rawPayload: Record<string, unknown>;
}

export interface SpedireProWebhookLogEntry {
  id: string;
  receivedAt: string;
  isPing: boolean;
  matched: boolean;
  targetType?: "website" | "custom" | null;
  targetId?: string | null;
  shipmentReference?: string | null;
  trackingNumber?: string | null;
  status?: string | null;
  summary: string;
}

/**
 * Converte lo stato o codice eccezione SpedirePRO in DetailedTrackingStatus di Shop NFC Bitora.
 */
export function mapSpedireProStatusToDetailed(
  rawStatus?: string | null,
  exceptionCode?: string | null
): DetailedTrackingStatus | null {
  if (exceptionCode && String(exceptionCode).trim().length > 0) {
    return "exception";
  }
  if (!rawStatus) return null;

  const s = String(rawStatus).trim().toLowerCase();
  if (!s) return null;

  // Codici brevi SpedirePRO (es. "E" = errore/eccezione, "C" = creata/completata, "S" = spedita, "D" = consegnata)
  if (s === "e" || s === "error" || s === "exception" || s === "failed") {
    return "exception";
  }
  if (
    s.includes("giacenz") ||
    s.includes("eccezion") ||
    s.includes("problem") ||
    s.includes("errore") ||
    s.includes("assente") ||
    s.includes("anomalia") ||
    s.includes("exception")
  ) {
    return "exception";
  }

  if (
    s === "cancelled" ||
    s === "canceled" ||
    s.includes("annullat") ||
    s.includes("cancellat")
  ) {
    return "cancelled";
  }

  if (
    s === "delivered" ||
    s === "d" ||
    s.includes("consegnat") ||
    s.includes("delivered")
  ) {
    return "delivered";
  }

  if (
    s === "out_for_delivery" ||
    s === "out-for-delivery" ||
    s.includes("in consegna") ||
    s.includes("out for delivery") ||
    s.includes("consegna oggi")
  ) {
    return "out_for_delivery";
  }

  if (
    s === "in_transit" ||
    s === "in-transit" ||
    s === "transit" ||
    s.includes("in transito") ||
    s.includes("transito") ||
    s.includes("hub") ||
    s.includes("smistamento")
  ) {
    return "in_transit";
  }

  if (
    s === "shipped" ||
    s === "picked_up" ||
    s === "picked-up" ||
    s.includes("spedit") ||
    s.includes("partit") ||
    s.includes("ritirat") ||
    s.includes("affidat") ||
    s.includes("presa in carico")
  ) {
    return "shipped";
  }

  if (
    s === "created" ||
    s === "ready" ||
    s === "ready_to_ship" ||
    s === "label_created" ||
    s === "booked" ||
    s === "pending" ||
    s.includes("creat") ||
    s.includes("elaborazion") ||
    s.includes("pront") ||
    s.includes("etichett")
  ) {
    return "ready_to_ship";
  }

  return null;
}

/**
 * Converte il nome/alias corriere di SpedirePRO in CarrierCode di Shop NFC Bitora.
 */
export function mapSpedireProCourierToCarrierCode(
  rawCourier?: string | null,
  trackingNumber?: string | null
): CarrierCode {
  if (rawCourier) {
    const c = String(rawCourier).trim().toLowerCase();
    if (c.includes("brt") || c.includes("bartolini") || c.includes("dpd")) return "brt";
    if (c.includes("gls")) return "gls";
    if (c.includes("dhl")) return "dhl";
    if (c.includes("sda") || c.includes("poste delivery")) return "sda";
    if (c.includes("poste") || c.includes("crono") || c.includes("pdb")) return "poste";
    if (c.includes("ups")) return "ups";
    if (c.includes("fedex")) return "fedex";
    if (c.includes("tnt")) return "tnt";
    if (c.includes("inpost") || c.includes("locker")) return "inpost";
  }

  if (trackingNumber) {
    const detected = detectCarrierFromNumber(trackingNumber);
    if (detected !== "other") return detected;
  }

  return "auto";
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === "number" && Number.isFinite(val)) {
      return String(val);
    }
  }
  return null;
}

/**
 * Analizza qualsiasi payload inviato da SpedirePRO al webhook.
 * Gestisce anche payload annidati (`data`, `shipment`, `payload`) e richieste di test connessione (`check-connection`).
 */
export function parseSpedireProWebhookPayload(
  body: unknown
): NormalizedSpedireProWebhook {
  const nowIso = new Date().toISOString();
  if (!body || typeof body !== "object") {
    return {
      isPing: true,
      shipmentReference: null,
      merchantReference: null,
      orderReference: null,
      trackingNumber: null,
      rawCourier: null,
      carrierCode: "auto",
      rawStatus: null,
      exceptionCode: null,
      detailedStatus: null,
      labelUrl: null,
      description: null,
      location: null,
      timestamp: nowIso,
      rawPayload: {},
    };
  }

  const root = body as Record<string, unknown>;
  const nested =
    (root.shipment && typeof root.shipment === "object"
      ? (root.shipment as Record<string, unknown>)
      : null) ||
    (root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : null) ||
    {};

  const merged: Record<string, unknown> = { ...nested, ...root };

  const shipmentReference = pickString(merged, [
    "reference",
    "shipment_reference",
    "shipment_id",
    "id_spedizione",
  ]);
  const merchantReference = pickString(merged, [
    "merchant_reference",
    "riferimento",
    "ddt_alpha",
    "custom_reference",
  ]);
  const orderReference = pickString(merged, [
    "order_reference",
    "order_id",
    "riferimento_numerico",
    "ddt_num",
    "order_number",
  ]);
  const trackingNumber = pickString(merged, [
    "tracker",
    "tracking_number",
    "tracking",
    "numero_spedizione",
    "awb",
    "waybill",
    "ldv",
  ]);
  const rawCourier = pickString(merged, [
    "courier",
    "carrier",
    "nome_corriere",
    "courier_name",
    "courier_slug",
    "courier_alias",
  ]);
  const rawStatus = pickString(merged, [
    "status",
    "state",
    "status_spedizione",
    "shipment_status",
    "event",
    "event_status",
  ]);
  const exceptionCode = pickString(merged, [
    "exception_code",
    "error_code",
    "anomalia",
  ]);
  const labelUrl = pickString(merged, [
    "label_url",
    "label",
    "pdf_url",
    "ldv_url",
  ]);
  const description = pickString(merged, [
    "description",
    "message",
    "status_description",
    "note",
    "event_description",
  ]);
  const location = pickString(merged, ["location", "city", "hub", "place"]);
  const timestamp =
    pickString(merged, ["timestamp", "updated_at", "created_at", "date", "event_date"]) ||
    nowIso;

  const isPing =
    !shipmentReference &&
    !merchantReference &&
    !orderReference &&
    !trackingNumber &&
    !rawStatus;

  const carrierCode = mapSpedireProCourierToCarrierCode(rawCourier, trackingNumber);
  const detailedStatus =
    mapSpedireProStatusToDetailed(rawStatus, exceptionCode) ||
    (trackingNumber ? "shipped" : null);

  return {
    isPing,
    shipmentReference,
    merchantReference,
    orderReference,
    trackingNumber,
    rawCourier,
    carrierCode,
    rawStatus,
    exceptionCode,
    detailedStatus,
    labelUrl,
    description,
    location,
    timestamp,
    rawPayload: root,
  };
}

/**
 * Restituisce l'elenco ordinato di identificativi con cui cercare l'ordine nel DB di Shop NFC Bitora.
 */
export function extractOrderLookupCandidates(
  parsed: NormalizedSpedireProWebhook
): string[] {
  const rawList = [
    parsed.merchantReference,
    parsed.orderReference,
    parsed.shipmentReference,
    parsed.trackingNumber,
  ];
  const unique = new Set<string>();
  for (const item of rawList) {
    if (item && item.trim()) {
      unique.add(item.trim());
    }
  }
  return Array.from(unique);
}

// ─── Client HTTP SpedirePRO Public API v1 ─────────────────────────────────────

async function spedireProRequest<T = Record<string, unknown>>(
  apiKey: string,
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: Record<string, unknown>;
    baseUrl?: string;
  } = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return {
      ok: false,
      status: 401,
      error: "Chiave API SpedirePRO mancante. Configurala in Admin → Spedizioni.",
    };
  }

  const base = (options.baseUrl || SPEDIREPRO_DEFAULT_BASE_URL).replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${base}${cleanPath}`;
  const method = options.method || "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${cleanKey}`,
        "X-Api-Key": cleanKey,
      },
      body: method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
      cache: "no-store",
    });

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const msg =
        (json &&
          typeof json === "object" &&
          ((json as Record<string, unknown>).message ||
            (json as Record<string, unknown>).error)) ||
        `Errore API SpedirePRO (HTTP ${res.status})`;
      return {
        ok: false,
        status: res.status,
        error: String(msg),
        data: json as T,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: (json ?? {}) as T,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error:
        err instanceof Error
          ? `Impossibile contattare SpedirePRO: ${err.message}`
          : "Errore di rete verso SpedirePRO",
    };
  }
}

/**
 * Verifica le credenziali SpedirePRO e recupera i dati account + saldo wallet.
 */
export async function verifySpedireProAccount(apiKey: string): Promise<{
  ok: boolean;
  name?: string;
  email?: string;
  walletCredits?: number | null;
  couriersCount?: number;
  message: string;
}> {
  const [meRes, walletRes, couriersRes] = await Promise.all([
    spedireProRequest<Record<string, unknown>>(apiKey, "/me", { method: "GET" }),
    spedireProRequest<Record<string, unknown>>(apiKey, "/wallet", { method: "GET" }),
    spedireProRequest<unknown>(apiKey, "/couriers", { method: "GET" }),
  ]);

  if (!meRes.ok && !walletRes.ok && !couriersRes.ok) {
    return {
      ok: false,
      message:
        meRes.error ||
        walletRes.error ||
        "Autenticazione fallita su SpedirePRO. Verifica la Chiave API.",
    };
  }

  const meData =
    (meRes.data?.data as Record<string, unknown> | undefined) || meRes.data || {};
  const walletData =
    (walletRes.data?.data as Record<string, unknown> | undefined) ||
    walletRes.data ||
    {};

  const name =
    pickString(meData, ["name", "full_name", "company", "username"]) || undefined;
  const email = pickString(meData, ["email"]) || undefined;

  const rawCredits =
    walletData.credits_amount ??
    walletData.balance ??
    walletData.credit ??
    meData.credits_amount ??
    meData.wallet;
  const walletCredits =
    rawCredits != null && !Number.isNaN(Number(rawCredits))
      ? Number(rawCredits)
      : null;

  const couriersList = Array.isArray(couriersRes.data)
    ? couriersRes.data
    : Array.isArray((couriersRes.data as Record<string, unknown> | undefined)?.data)
      ? ((couriersRes.data as Record<string, unknown>).data as unknown[])
      : [];

  const parts = ["Connessione SpedirePRO attiva"];
  if (name || email) parts.push(`Account: ${[name, email].filter(Boolean).join(" · ")}`);
  if (walletCredits != null) parts.push(`Saldo Wallet: € ${walletCredits.toFixed(2)}`);
  if (couriersList.length > 0) parts.push(`${couriersList.length} corrieri abilitati`);

  return {
    ok: true,
    name,
    email,
    walletCredits,
    couriersCount: couriersList.length,
    message: parts.join(" — "),
  };
}

/**
 * Richiede le tariffe/quotazioni corrieri su SpedirePRO per una tratta e colli.
 */
export async function fetchSpedireProQuotes(
  apiKey: string,
  params: {
    from: SpedireProAddress;
    to: SpedireProAddress;
    packages: SpedireProPackage[];
  }
): Promise<{
  ok: boolean;
  quotes: SpedireProCourierQuote[];
  error?: string;
}> {
  const payload = {
    from: {
      name: params.from.name,
      company: params.from.company || params.from.name,
      street: params.from.street,
      city: params.from.city,
      postcode: params.from.postcode,
      postal_code: params.from.postcode,
      province: params.from.province,
      country: params.from.country || "IT",
      phone: params.from.phone,
      email: params.from.email,
    },
    to: {
      name: params.to.name,
      company: params.to.company || "",
      street: params.to.street,
      city: params.to.city,
      postcode: params.to.postcode,
      postal_code: params.to.postcode,
      province: params.to.province,
      country: params.to.country || "IT",
      phone: params.to.phone,
      email: params.to.email,
    },
    packages: params.packages.map((p) => ({
      width: Math.max(1, Number(p.width) || 20),
      height: Math.max(1, Number(p.height) || 15),
      depth: Math.max(1, Number(p.depth) || 5),
      length: Math.max(1, Number(p.depth) || 5),
      weight: Math.max(0.1, Number(p.weight) || 0.5),
    })),
  };

  const res = await spedireProRequest<unknown>(apiKey, "/get-quotes", {
    method: "POST",
    body: payload,
  });

  if (!res.ok) {
    return { ok: false, quotes: [], error: res.error };
  }

  const rawList: unknown[] = Array.isArray(res.data)
    ? res.data
    : Array.isArray((res.data as Record<string, unknown> | undefined)?.data)
      ? ((res.data as Record<string, unknown>).data as unknown[])
      : Array.isArray((res.data as Record<string, unknown> | undefined)?.quotes)
        ? ((res.data as Record<string, unknown>).quotes as unknown[])
        : [];

  const quotes: SpedireProCourierQuote[] = rawList
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((item, idx) => {
      const alias =
        pickString(item, ["alias", "courier", "slug", "code", "id"]) ||
        `courier_${idx}`;
      const courierName =
        pickString(item, ["name", "courier_name", "title", "carrier", "alias"]) ||
        alias;
      const serviceName =
        pickString(item, ["service", "service_name", "description"]) || undefined;
      const rawPrice =
        item.final_price_discounted ??
        item.final_price_undiscounted ??
        item.sell_price ??
        item.price ??
        item.rate ??
        item.amount ??
        0;
      const price = Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : 0;
      const deliveryDays = pickString(item, [
        "delivery_time",
        "delivery_days",
        "estimated_delivery",
        "transit_time",
      ]);
      const logo = pickString(item, ["logo", "image", "icon"]);

      return {
        alias,
        courierName,
        serviceName,
        price,
        currency: "EUR",
        deliveryDays,
        logo,
        raw: item,
      };
    })
    .sort((a, b) => a.price - b.price);

  return { ok: true, quotes };
}

/**
 * Crea una spedizione ed etichetta su SpedirePRO (`POST /create-label`).
 */
export async function createSpedireProLabel(
  apiKey: string,
  params: {
    courier: string;
    orderReference: string;
    merchantReference?: string;
    from: SpedireProAddress;
    to: SpedireProAddress;
    packages: SpedireProPackage[];
    contentDescription?: string;
    notes?: string;
    cashOnDeliveryAmount?: number;
  }
): Promise<SpedireProShipmentResponse> {
  const sender = {
    name: params.from.name,
    company: params.from.company || params.from.name,
    street: params.from.street,
    city: params.from.city,
    postcode: params.from.postcode,
    postal_code: params.from.postcode,
    province: params.from.province,
    country: params.from.country || "IT",
    phone: params.from.phone,
    email: params.from.email,
  };

  const receiver = {
    name: params.to.name,
    company: params.to.company || "",
    street: params.to.street,
    city: params.to.city,
    postcode: params.to.postcode,
    postal_code: params.to.postcode,
    province: params.to.province,
    country: params.to.country || "IT",
    phone: params.to.phone,
    email: params.to.email,
  };

  const packages = params.packages.map((p) => ({
    width: Math.max(1, Number(p.width) || 20),
    height: Math.max(1, Number(p.height) || 15),
    depth: Math.max(1, Number(p.depth) || 5),
    length: Math.max(1, Number(p.depth) || 5),
    weight: Math.max(0.1, Number(p.weight) || 0.5),
  }));

  const body: Record<string, unknown> = {
    courier: params.courier,
    order_reference: params.orderReference,
    merchant_reference: params.merchantReference || params.orderReference,
    sender,
    receiver,
    from: sender,
    to: receiver,
    packages,
    content: params.contentDescription || "Supporti e Tag NFC",
    notes: params.notes || "",
  };

  if (params.cashOnDeliveryAmount && params.cashOnDeliveryAmount > 0) {
    body.cash_on_delivery = params.cashOnDeliveryAmount;
  }

  const res = await spedireProRequest<Record<string, unknown>>(
    apiKey,
    "/create-label",
    {
      method: "POST",
      body,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error || "Errore durante la creazione della spedizione su SpedirePRO",
      raw: res.data,
    };
  }

  const root = res.data || {};
  const inner =
    (root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : null) ||
    (root.shipment && typeof root.shipment === "object"
      ? (root.shipment as Record<string, unknown>)
      : null) ||
    root;

  const reference = pickString(inner, ["reference", "shipment_reference", "id"]);
  const trackingNumber = pickString(inner, [
    "tracker",
    "tracking_number",
    "tracking",
    "awb",
  ]);
  const courier = pickString(inner, ["courier", "carrier"]) || params.courier;
  const status = pickString(inner, ["status", "state"]) || "created";
  const labelUrl = pickString(inner, ["label_url", "label", "url"]);
  const rawPrice = inner.price ?? inner.amount ?? inner.sell_price;
  const price =
    rawPrice != null && Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : null;

  return {
    ok: true,
    reference,
    trackingNumber,
    courier,
    status,
    price,
    labelUrl,
    raw: root,
  };
}

/**
 * Ottiene il link di download PDF della lettera di vettura per una spedizione esistente (`POST /get-label`).
 */
export async function fetchSpedireProLabelUrl(
  apiKey: string,
  reference: string
): Promise<{ ok: boolean; url?: string; expire?: string | null; error?: string }> {
  const res = await spedireProRequest<Record<string, unknown>>(
    apiKey,
    "/get-label",
    {
      method: "POST",
      body: { reference: reference.trim() },
    }
  );

  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  const root = res.data || {};
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const url = pickString(inner, ["url", "label_url", "download_url", "link"]);
  const expire = pickString(inner, ["expire", "expires_at"]);

  if (!url) {
    return {
      ok: false,
      error: "Etichetta PDF non ancora disponibile su SpedirePRO. Riprova tra qualche istante.",
    };
  }

  return { ok: true, url, expire };
}

/**
 * Recupera i dettagli e lo stato aggiornato di una spedizione SpedirePRO (`POST /shipment`).
 */
export async function fetchSpedireProShipment(
  apiKey: string,
  lookup: {
    reference?: string;
    tracker?: string;
    orderReference?: string;
    merchantReference?: string;
  }
): Promise<SpedireProShipmentResponse> {
  const body: Record<string, unknown> = {};
  if (lookup.reference) body.reference = lookup.reference.trim();
  if (lookup.tracker) body.tracker = lookup.tracker.trim();
  if (lookup.orderReference) body.order_reference = lookup.orderReference.trim();
  if (lookup.merchantReference) body.merchant_reference = lookup.merchantReference.trim();

  const res = await spedireProRequest<Record<string, unknown>>(apiKey, "/shipment", {
    method: "POST",
    body,
  });

  if (!res.ok) {
    return { ok: false, error: res.error, raw: res.data };
  }

  const root = res.data || {};
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  return {
    ok: true,
    reference: pickString(inner, ["reference", "id"]),
    trackingNumber: pickString(inner, ["tracker", "tracking_number", "awb"]),
    courier: pickString(inner, ["courier", "carrier"]),
    status: pickString(inner, ["status", "state"]),
    labelUrl: pickString(inner, ["label_url", "label"]),
    raw: root,
  };
}
