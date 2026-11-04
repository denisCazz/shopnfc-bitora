/**
 * Persistenza e processamento Webhook SpedirePRO — Shop NFC Bitora
 *
 * - Legge/salva la configurazione SpedirePRO in `app_settings` (`key = "spedirepro"`).
 * - Registra gli ultimi 30 webhook ricevuti in `app_settings` (`key = "spedirepro_webhook_logs"`).
 * - Sincronizza gli eventi ricevuti da SpedirePRO con:
 *   1) Tracking Clienti Diretti Extra-Sito (`custom_trackings_list`)
 *   2) Ordini Sito Web (`orders` + `order_tracking_meta_map`)
 *   inviando l'email di aggiornamento stato al cliente quando previsto.
 */

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { appSettings, orders, profiles } from "@/db/schema";
import {
  claimStatusEmail,
  releaseStatusEmail,
  sendOrderStatusUpdateEmail,
} from "@/lib/email";
import { formatOrderNumber } from "@/lib/order-number";
import {
  DEFAULT_SPEDIREPRO_CONFIG,
  type NormalizedSpedireProWebhook,
  type SpedireProConfig,
  type SpedireProWebhookLogEntry,
  extractOrderLookupCandidates,
  parseSpedireProWebhookPayload,
} from "@/lib/spedirepro";
import {
  type DetailedTrackingStatus,
  type OrderTrackingMeta,
  getTrackingStatusDef,
  mapDetailedToBaseOrderStatus,
} from "@/lib/tracking";
import {
  getCustomTrackingsList,
  getOrderTrackingMetaMap,
  saveCustomTrackingsList,
  saveOrderTrackingMetaMap,
} from "@/lib/tracking-server";

const SPEDIREPRO_CONFIG_KEY = "spedirepro";
const SPEDIREPRO_LOGS_KEY = "spedirepro_webhook_logs";
const MAX_WEBHOOK_LOGS = 30;

function mergeSpedireProConfig(raw: unknown): SpedireProConfig {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_SPEDIREPRO_CONFIG,
      apiKey: process.env.SPEDIREPRO_API_KEY || DEFAULT_SPEDIREPRO_CONFIG.apiKey,
      webhookSecret:
        process.env.SPEDIREPRO_WEBHOOK_SECRET ||
        DEFAULT_SPEDIREPRO_CONFIG.webhookSecret,
    };
  }
  const obj = raw as Record<string, unknown>;
  const senderObj =
    obj.sender && typeof obj.sender === "object"
      ? (obj.sender as Record<string, unknown>)
      : {};
  const pkgObj =
    obj.defaultPackage && typeof obj.defaultPackage === "object"
      ? (obj.defaultPackage as Record<string, unknown>)
      : {};

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : true,
    apiKey:
      typeof obj.apiKey === "string" && obj.apiKey.trim()
        ? obj.apiKey.trim()
        : process.env.SPEDIREPRO_API_KEY || "",
    webhookSecret:
      typeof obj.webhookSecret === "string"
        ? obj.webhookSecret.trim()
        : process.env.SPEDIREPRO_WEBHOOK_SECRET || "",
    autoNotifyCustomer:
      typeof obj.autoNotifyCustomer === "boolean" ? obj.autoNotifyCustomer : true,
    sender: {
      name:
        typeof senderObj.name === "string" && senderObj.name.trim()
          ? senderObj.name.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.name,
      company:
        typeof senderObj.company === "string"
          ? senderObj.company.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.company,
      street:
        typeof senderObj.street === "string" && senderObj.street.trim()
          ? senderObj.street.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.street,
      city:
        typeof senderObj.city === "string" && senderObj.city.trim()
          ? senderObj.city.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.city,
      postcode:
        typeof senderObj.postcode === "string" && senderObj.postcode.trim()
          ? senderObj.postcode.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.postcode,
      province:
        typeof senderObj.province === "string" && senderObj.province.trim()
          ? senderObj.province.trim().toUpperCase()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.province,
      country:
        typeof senderObj.country === "string" && senderObj.country.trim()
          ? senderObj.country.trim().toUpperCase()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.country,
      phone:
        typeof senderObj.phone === "string" && senderObj.phone.trim()
          ? senderObj.phone.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.phone,
      email:
        typeof senderObj.email === "string" && senderObj.email.trim()
          ? senderObj.email.trim()
          : DEFAULT_SPEDIREPRO_CONFIG.sender.email,
    },
    defaultPackage: {
      width: Number(pkgObj.width) > 0 ? Number(pkgObj.width) : 20,
      height: Number(pkgObj.height) > 0 ? Number(pkgObj.height) : 15,
      depth: Number(pkgObj.depth) > 0 ? Number(pkgObj.depth) : 5,
      weight: Number(pkgObj.weight) > 0 ? Number(pkgObj.weight) : 0.5,
    },
  };
}

export async function getSpedireProConfig(): Promise<SpedireProConfig> {
  try {
    const db = getDb();
    const [row] = await db
      .select({ value: appSettings.value })
      .from(appSettings)
      .where(eq(appSettings.key, SPEDIREPRO_CONFIG_KEY))
      .limit(1);
    return mergeSpedireProConfig(row?.value);
  } catch {
    return mergeSpedireProConfig(null);
  }
}

export async function saveSpedireProConfig(
  config: SpedireProConfig
): Promise<SpedireProConfig> {
  const normalized = mergeSpedireProConfig(config);
  const db = getDb();
  await db
    .insert(appSettings)
    .values({
      key: SPEDIREPRO_CONFIG_KEY,
      value: normalized as unknown as Record<string, unknown>,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: {
        value: normalized as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      },
    });
  return normalized;
}

export async function getSpedireProWebhookLogs(): Promise<
  SpedireProWebhookLogEntry[]
> {
  try {
    const db = getDb();
    const [row] = await db
      .select({ value: appSettings.value })
      .from(appSettings)
      .where(eq(appSettings.key, SPEDIREPRO_LOGS_KEY))
      .limit(1);
    const val = row?.value as { items?: unknown } | undefined;
    if (val && Array.isArray(val.items)) {
      return val.items as SpedireProWebhookLogEntry[];
    }
    return [];
  } catch {
    return [];
  }
}

export async function appendSpedireProWebhookLog(
  entry: SpedireProWebhookLogEntry
): Promise<void> {
  try {
    const current = await getSpedireProWebhookLogs();
    const next = [entry, ...current].slice(0, MAX_WEBHOOK_LOGS);
    const db = getDb();
    await db
      .insert(appSettings)
      .values({
        key: SPEDIREPRO_LOGS_KEY,
        value: { items: next },
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: { items: next },
          updatedAt: new Date(),
        },
      });
  } catch {
    // Non bloccare il webhook se il logging fallisce
  }
}

function customerEmailFingerprint(parts: {
  status: string;
  trackingNumber?: string | null;
  supplierPreviewUrl?: string | null;
  graphicNote?: string | null;
  publicNote?: string | null;
  estimatedDelivery?: string | null;
}): string {
  return [
    parts.status,
    parts.trackingNumber?.trim() || "",
    parts.supplierPreviewUrl?.trim() || "",
    parts.graphicNote?.trim() || "",
    parts.publicNote?.trim() || "",
    parts.estimatedDelivery?.trim() || "",
  ].join("\u001f");
}

function parseNumericOrderId(candidate: string): number | null {
  const cleaned = candidate
    .trim()
    .toUpperCase()
    .replace(/^#/, "")
    .replace(/^ORD[-_]?/, "")
    .replace(/\/A$/, "")
    .trim();
  if (/^\d+$/.test(cleaned)) {
    const n = Number.parseInt(cleaned, 10);
    if (Number.isSafeInteger(n) && n > 0) return n;
  }
  return null;
}

export async function processSpedireProWebhook(rawBody: unknown): Promise<{
  ok: boolean;
  isPing: boolean;
  matched: boolean;
  targetType?: "website" | "custom" | null;
  targetId?: string | null;
  status?: DetailedTrackingStatus | null;
  trackingNumber?: string | null;
}> {
  const parsed: NormalizedSpedireProWebhook = parseSpedireProWebhookPayload(rawBody);
  const nowIso = new Date().toISOString();

  if (parsed.isPing) {
    await appendSpedireProWebhookLog({
      id: `wh-${Date.now()}`,
      receivedAt: nowIso,
      isPing: true,
      matched: false,
      summary: "Test di connessione SpedirePRO (check-connection) ricevuto con successo.",
    });
    return {
      ok: true,
      isPing: true,
      matched: false,
    };
  }

  const config = await getSpedireProConfig();
  const candidates = extractOrderLookupCandidates(parsed);
  const upperCandidates = candidates.map((c) => c.toUpperCase());

  // 1) Cerca nei Custom Trackings Extra-Sito
  const customList = await getCustomTrackingsList();
  const customIdx = customList.findIndex((item) => {
    const codeUpper = item.code.toUpperCase();
    const refUpper = (item.spedireProReference || "").trim().toUpperCase();
    const trkUpper = (item.carrierTrackingNumber || "").trim().toUpperCase();
    return upperCandidates.some(
      (cand) =>
        cand === codeUpper ||
        (refUpper && cand === refUpper) ||
        (trkUpper && cand === trkUpper)
    );
  });

  if (customIdx >= 0) {
    const prev = customList[customIdx];
    const nextStatus: DetailedTrackingStatus =
      parsed.detailedStatus || prev.trackingStatus;
    const nextCarrier =
      parsed.carrierCode !== "auto" ? parsed.carrierCode : prev.carrier;
    const nextTrackingNumber =
      parsed.trackingNumber || prev.carrierTrackingNumber || null;
    const statusDef = getTrackingStatusDef(nextStatus);

    const eventDesc = [
      parsed.description || statusDef.description,
      parsed.location ? `(${parsed.location})` : null,
    ]
      .filter(Boolean)
      .join(" ");

    const statusOrTrackChanged =
      prev.trackingStatus !== nextStatus ||
      (parsed.trackingNumber &&
        parsed.trackingNumber !== prev.carrierTrackingNumber) ||
      !!parsed.description;

    const nextHistory = statusOrTrackChanged
      ? [
          {
            id: `sp-${Date.now()}`,
            status: nextStatus,
            title: `${statusDef.label} (SpedirePRO)`,
            description: eventDesc,
            location: parsed.location || undefined,
            timestamp: nowIso,
          },
          ...(prev.history || []),
        ]
      : prev.history || [];

    const updated = {
      ...prev,
      trackingStatus: nextStatus,
      carrier: nextCarrier,
      carrierTrackingNumber: nextTrackingNumber,
      spedireProReference:
        parsed.shipmentReference || prev.spedireProReference || null,
      spedireProCourier: parsed.rawCourier || prev.spedireProCourier || null,
      spedireProLabelUrl: parsed.labelUrl || prev.spedireProLabelUrl || null,
      spedireProStatus: parsed.rawStatus || prev.spedireProStatus || null,
      updatedAt: nowIso,
      history: nextHistory,
    };

    const fingerprint = customerEmailFingerprint({
      status: updated.trackingStatus,
      trackingNumber: updated.carrierTrackingNumber,
      supplierPreviewUrl: updated.supplierPreviewUrl,
      graphicNote: updated.graphicNote,
      publicNote: updated.publicNote,
      estimatedDelivery: updated.estimatedDelivery,
    });
    const previousFingerprint = customerEmailFingerprint({
      status: prev.trackingStatus,
      trackingNumber: prev.carrierTrackingNumber,
      supplierPreviewUrl: prev.supplierPreviewUrl,
      graphicNote: prev.graphicNote,
      publicNote: prev.publicNote,
      estimatedDelivery: prev.estimatedDelivery,
    });
    const claimKey = `custom:${updated.code}:${fingerprint}`;
    const willEmail =
      config.autoNotifyCustomer &&
      !!updated.customerEmail &&
      fingerprint !== previousFingerprint &&
      prev.lastEmailFingerprint !== fingerprint &&
      claimStatusEmail(claimKey);

    if (willEmail) {
      updated.lastEmailFingerprint = fingerprint;
      updated.lastEmailedAt = nowIso;
    }

    customList[customIdx] = updated;
    await saveCustomTrackingsList(customList);

    if (willEmail && updated.customerEmail) {
      const sendRes = await sendOrderStatusUpdateEmail({
        trackingCode: updated.code,
        customerEmail: updated.customerEmail,
        customerName: updated.customerName,
        customerCompany: updated.customerCompany,
        status: updated.trackingStatus,
        trackingNumber: updated.carrierTrackingNumber,
        itemsSummary: updated.itemsSummary,
        totalAmount: updated.totalAmount,
        supplierPreviewUrl: updated.supplierPreviewUrl,
        graphicNote: updated.graphicNote,
        publicNote: updated.publicNote,
        estimatedDelivery: updated.estimatedDelivery,
      });
      if (!sendRes.ok) {
        releaseStatusEmail(claimKey);
      }
    }

    await appendSpedireProWebhookLog({
      id: `wh-${Date.now()}`,
      receivedAt: nowIso,
      isPing: false,
      matched: true,
      targetType: "custom",
      targetId: updated.code,
      shipmentReference: updated.spedireProReference,
      trackingNumber: updated.carrierTrackingNumber,
      status: nextStatus,
      summary: `Aggiornato tracking diretto ${updated.code} -> ${statusDef.shortLabel}${
        updated.carrierTrackingNumber ? ` (${updated.carrierTrackingNumber})` : ""
      }`,
    });

    return {
      ok: true,
      isPing: false,
      matched: true,
      targetType: "custom",
      targetId: updated.code,
      status: nextStatus,
      trackingNumber: updated.carrierTrackingNumber,
    };
  }

  // 2) Cerca negli Ordini Sito Web
  const db = getDb();
  const metaMap = await getOrderTrackingMetaMap();
  let matchedOrder: typeof orders.$inferSelect | undefined;

  for (const cand of candidates) {
    const numId = parseNumericOrderId(cand);
    if (numId) {
      const [row] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, numId))
        .limit(1);
      if (row) {
        matchedOrder = row;
        break;
      }
    }
  }

  if (!matchedOrder) {
    const allOrders = await db.select().from(orders);
    matchedOrder = allOrders.find((o) => {
      const m = metaMap[String(o.id)];
      const trkUpper = (
        m?.carrierTrackingNumber ||
        o.trackingNumber ||
        ""
      )
        .trim()
        .toUpperCase();
      const refUpper = (m?.spedireProReference || "").trim().toUpperCase();
      const fmtUpper = formatOrderNumber(o.id).toUpperCase();

      return upperCandidates.some(
        (cand) =>
          cand === fmtUpper ||
          (refUpper && cand === refUpper) ||
          (trkUpper && cand === trkUpper)
      );
    });
  }

  if (matchedOrder) {
    const prevMeta = metaMap[String(matchedOrder.id)];
    const currentDetailed =
      prevMeta?.trackingStatus ||
      (matchedOrder.trackingStatus as DetailedTrackingStatus) ||
      "order_received";
    const nextStatus: DetailedTrackingStatus =
      parsed.detailedStatus || currentDetailed;
    const nextCarrier =
      parsed.carrierCode !== "auto"
        ? parsed.carrierCode
        : prevMeta?.carrier || "auto";
    const nextTrackingNumber =
      parsed.trackingNumber ||
      prevMeta?.carrierTrackingNumber ||
      matchedOrder.trackingNumber ||
      null;
    const statusDef = getTrackingStatusDef(nextStatus);

    const prevHistory = prevMeta?.history || [
      {
        id: `ord-${matchedOrder.id}-init`,
        status: "order_received" as DetailedTrackingStatus,
        title: "Ordine ricevuto",
        description: "Ordine registrato su Shop NFC Bitora.",
        timestamp: matchedOrder.createdAt.toISOString(),
      },
    ];

    const eventDesc = [
      parsed.description || statusDef.description,
      parsed.location ? `(${parsed.location})` : null,
    ]
      .filter(Boolean)
      .join(" ");

    const statusOrTrackChanged =
      !prevMeta ||
      prevMeta.trackingStatus !== nextStatus ||
      (parsed.trackingNumber &&
        parsed.trackingNumber !== prevMeta.carrierTrackingNumber) ||
      !!parsed.description;

    const nextHistory = statusOrTrackChanged
      ? [
          {
            id: `sp-${Date.now()}`,
            status: nextStatus,
            title: `${statusDef.label} (SpedirePRO)`,
            description: eventDesc,
            location: parsed.location || undefined,
            timestamp: nowIso,
          },
          ...prevHistory,
        ]
      : prevHistory;

    const updatedMeta: OrderTrackingMeta = {
      orderId: matchedOrder.id,
      trackingStatus: nextStatus,
      carrier: nextCarrier,
      carrierTrackingNumber: nextTrackingNumber,
      graphicStatus: prevMeta?.graphicStatus || "not_required",
      graphicNote: prevMeta?.graphicNote || null,
      supplierPreviewUrl: prevMeta?.supplierPreviewUrl || null,
      estimatedDelivery: prevMeta?.estimatedDelivery || null,
      publicNote: prevMeta?.publicNote || null,
      updatedAt: nowIso,
      history: nextHistory,
      lastEmailFingerprint: prevMeta?.lastEmailFingerprint ?? null,
      lastEmailedAt: prevMeta?.lastEmailedAt ?? null,
      spedireProReference:
        parsed.shipmentReference || prevMeta?.spedireProReference || null,
      spedireProCourier:
        parsed.rawCourier || prevMeta?.spedireProCourier || null,
      spedireProLabelUrl:
        parsed.labelUrl || prevMeta?.spedireProLabelUrl || null,
      spedireProStatus:
        parsed.rawStatus || prevMeta?.spedireProStatus || null,
    };

    let customerEmail = matchedOrder.guestEmail ?? "";
    let customerName = "";
    const billing = matchedOrder.billingAddress as Record<string, string> | null;
    const shipping = matchedOrder.shippingAddress as Record<string, string> | null;

    if (matchedOrder.userId) {
      const [prof] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.id, matchedOrder.userId))
        .limit(1);
      if (prof) {
        customerEmail = prof.email ?? customerEmail;
        customerName = [prof.firstName, prof.lastName].filter(Boolean).join(" ");
      }
    }
    if (!customerEmail && billing?.email) customerEmail = billing.email;
    if (!customerEmail && shipping?.email) customerEmail = shipping.email;
    if (!customerName && shipping?.name) customerName = shipping.name;
    if (!customerName && billing?.name) customerName = billing.name;

    const fingerprint = customerEmailFingerprint({
      status: updatedMeta.trackingStatus,
      trackingNumber: updatedMeta.carrierTrackingNumber,
      supplierPreviewUrl: updatedMeta.supplierPreviewUrl,
      graphicNote: updatedMeta.graphicNote,
      publicNote: updatedMeta.publicNote,
      estimatedDelivery: updatedMeta.estimatedDelivery,
    });
    const previousFingerprint = prevMeta
      ? customerEmailFingerprint({
          status: prevMeta.trackingStatus,
          trackingNumber: prevMeta.carrierTrackingNumber,
          supplierPreviewUrl: prevMeta.supplierPreviewUrl,
          graphicNote: prevMeta.graphicNote,
          publicNote: prevMeta.publicNote,
          estimatedDelivery: prevMeta.estimatedDelivery,
        })
      : null;

    const claimKey = `website:${matchedOrder.id}:${fingerprint}`;
    const willEmail =
      config.autoNotifyCustomer &&
      !!customerEmail &&
      fingerprint !== previousFingerprint &&
      prevMeta?.lastEmailFingerprint !== fingerprint &&
      claimStatusEmail(claimKey);

    if (willEmail) {
      updatedMeta.lastEmailFingerprint = fingerprint;
      updatedMeta.lastEmailedAt = nowIso;
    }

    metaMap[String(matchedOrder.id)] = updatedMeta;
    await saveOrderTrackingMetaMap(metaMap);

    const baseStatus = mapDetailedToBaseOrderStatus(nextStatus);
    await db
      .update(orders)
      .set({
        status: baseStatus,
        trackingNumber: nextTrackingNumber,
        trackingStatus: nextStatus,
        trackingCarrier: nextCarrier,
        trackingHistory: nextHistory as unknown as Record<string, unknown>[],
        updatedAt: new Date(),
      })
      .where(eq(orders.id, matchedOrder.id));

    if (willEmail) {
      const sendRes = await sendOrderStatusUpdateEmail({
        orderId: matchedOrder.id,
        customerEmail,
        customerName: customerName || "Cliente",
        status: nextStatus,
        trackingNumber: nextTrackingNumber,
        supplierPreviewUrl: updatedMeta.supplierPreviewUrl,
        graphicNote: updatedMeta.graphicNote,
        publicNote: updatedMeta.publicNote,
        estimatedDelivery: updatedMeta.estimatedDelivery,
      });
      if (!sendRes.ok) {
        releaseStatusEmail(claimKey);
      }
    }

    const orderLabel = formatOrderNumber(matchedOrder.id);
    await appendSpedireProWebhookLog({
      id: `wh-${Date.now()}`,
      receivedAt: nowIso,
      isPing: false,
      matched: true,
      targetType: "website",
      targetId: orderLabel,
      shipmentReference: updatedMeta.spedireProReference,
      trackingNumber: nextTrackingNumber,
      status: nextStatus,
      summary: `Aggiornato Ordine #${orderLabel} -> ${statusDef.shortLabel}${
        nextTrackingNumber ? ` (${nextTrackingNumber})` : ""
      }`,
    });

    return {
      ok: true,
      isPing: false,
      matched: true,
      targetType: "website",
      targetId: orderLabel,
      status: nextStatus,
      trackingNumber: nextTrackingNumber,
    };
  }

  // Nessun ordine trovato per questo evento: logghiamo comunque e rispondiamo 200 OK
  await appendSpedireProWebhookLog({
    id: `wh-${Date.now()}`,
    receivedAt: nowIso,
    isPing: false,
    matched: false,
    shipmentReference: parsed.shipmentReference,
    trackingNumber: parsed.trackingNumber,
    status: parsed.detailedStatus || parsed.rawStatus,
    summary: `Evento SpedirePRO ricevuto ma nessun ordine corrispondente per: ${
      candidates.join(", ") || "nessun riferimento"
    }`,
  });

  return {
    ok: true,
    isPing: false,
    matched: false,
    status: parsed.detailedStatus,
    trackingNumber: parsed.trackingNumber,
  };
}
