"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { formatOrderNumber } from "@/lib/order-number";
import {
  type SpedireProAddress,
  type SpedireProConfig,
  type SpedireProCourierQuote,
  type SpedireProPackage,
  type SpedireProWebhookLogEntry,
  createSpedireProLabel,
  fetchSpedireProLabelUrl,
  fetchSpedireProQuotes,
  fetchSpedireProShipment,
  mapSpedireProCourierToCarrierCode,
  mapSpedireProStatusToDetailed,
  verifySpedireProAccount,
} from "@/lib/spedirepro";
import {
  getSpedireProConfig,
  getSpedireProWebhookLogs,
  processSpedireProWebhook,
  saveSpedireProConfig,
} from "@/lib/spedirepro-server";
import {
  type CustomTrackingRecord,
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

async function requireAdmin() {
  const user = await getUser();
  if (!user || user.role !== "admin") {
    throw new Error("Non autorizzato");
  }
  return user;
}

export async function getAdminSpedireProState(): Promise<{
  config: SpedireProConfig;
  logs: SpedireProWebhookLogEntry[];
}> {
  await requireAdmin();
  const [config, logs] = await Promise.all([
    getSpedireProConfig(),
    getSpedireProWebhookLogs(),
  ]);
  return { config, logs };
}

export async function saveAdminSpedireProConfig(
  input: SpedireProConfig
): Promise<{
  ok: boolean;
  message: string;
  config?: SpedireProConfig;
}> {
  await requireAdmin();
  try {
    const saved = await saveSpedireProConfig(input);
    revalidatePath("/admin/spedizioni");
    revalidatePath("/admin/tracking");
    revalidatePath("/admin/orders");
    return {
      ok: true,
      message: "Configurazione SpedirePRO salvata correttamente.",
      config: saved,
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof Error
          ? e.message
          : "Errore durante il salvataggio della configurazione SpedirePRO",
    };
  }
}

export async function testAdminSpedireProConnection(
  overrideApiKey?: string
): Promise<{
  ok: boolean;
  message: string;
  walletCredits?: number | null;
  couriersCount?: number;
}> {
  await requireAdmin();
  const config = await getSpedireProConfig();
  const apiKey = (overrideApiKey ?? config.apiKey).trim();
  if (!apiKey) {
    return {
      ok: false,
      message:
        "Inserisci prima la Chiave API SpedirePRO (generata su SpedirePRO dopo aver salvato l'URL Webhook).",
    };
  }

  return verifySpedireProAccount(apiKey);
}

export async function getAdminSpedireProQuotes(input: {
  to: SpedireProAddress;
  packages: SpedireProPackage[];
  fromOverride?: SpedireProAddress;
}): Promise<{
  ok: boolean;
  quotes: SpedireProCourierQuote[];
  error?: string;
}> {
  await requireAdmin();
  const config = await getSpedireProConfig();
  if (!config.apiKey.trim()) {
    return {
      ok: false,
      quotes: [],
      error:
        "Chiave API SpedirePRO non configurata. Vai in Admin → Spedizioni per inserirla.",
    };
  }

  return fetchSpedireProQuotes(config.apiKey, {
    from: input.fromOverride || config.sender,
    to: input.to,
    packages:
      input.packages && input.packages.length > 0
        ? input.packages
        : [config.defaultPackage],
  });
}

export async function createAdminSpedireProShipment(input: {
  targetType: "website" | "custom";
  orderId?: number;
  customCode?: string;
  courier: string;
  to: SpedireProAddress;
  packages: SpedireProPackage[];
  fromOverride?: SpedireProAddress;
  contentDescription?: string;
  notes?: string;
  cashOnDeliveryAmount?: number;
}): Promise<{
  ok: boolean;
  reference?: string | null;
  trackingNumber?: string | null;
  labelUrl?: string | null;
  carrier?: string | null;
  updatedMeta?: OrderTrackingMeta;
  updatedCustom?: CustomTrackingRecord;
  error?: string;
}> {
  await requireAdmin();
  const config = await getSpedireProConfig();
  if (!config.apiKey.trim()) {
    return {
      ok: false,
      error:
        "Chiave API SpedirePRO non configurata. Vai in Admin → Spedizioni per inserirla.",
    };
  }

  const orderRef =
    input.targetType === "website" && input.orderId
      ? formatOrderNumber(input.orderId)
      : input.customCode || `SP-${Date.now()}`;

  const created = await createSpedireProLabel(config.apiKey, {
    courier: input.courier,
    orderReference: orderRef,
    merchantReference: orderRef,
    from: input.fromOverride || config.sender,
    to: input.to,
    packages:
      input.packages && input.packages.length > 0
        ? input.packages
        : [config.defaultPackage],
    contentDescription: input.contentDescription,
    notes: input.notes,
    cashOnDeliveryAmount: input.cashOnDeliveryAmount,
  });

  if (!created.ok) {
    return {
      ok: false,
      error: created.error || "Impossibile creare la spedizione su SpedirePRO",
    };
  }

  // Se l'etichetta non è subito nel payload di create-label ma abbiamo il reference, proviamo a richiederla
  let labelUrl = created.labelUrl || null;
  if (!labelUrl && created.reference) {
    const labelRes = await fetchSpedireProLabelUrl(
      config.apiKey,
      created.reference
    );
    if (labelRes.ok && labelRes.url) {
      labelUrl = labelRes.url;
    }
  }

  const nowIso = new Date().toISOString();
  const mappedCarrier = mapSpedireProCourierToCarrierCode(
    created.courier || input.courier,
    created.trackingNumber
  );
  const nextStatus: DetailedTrackingStatus = created.trackingNumber
    ? "shipped"
    : mapSpedireProStatusToDetailed(created.status) || "ready_to_ship";
  const statusDef = getTrackingStatusDef(nextStatus);

  if (input.targetType === "custom" && input.customCode) {
    const list = await getCustomTrackingsList();
    const idx = list.findIndex(
      (c) => c.code.toUpperCase() === input.customCode!.trim().toUpperCase()
    );
    if (idx >= 0) {
      const prev = list[idx];
      const updated: CustomTrackingRecord = {
        ...prev,
        trackingStatus: nextStatus,
        carrier: mappedCarrier !== "auto" ? mappedCarrier : prev.carrier,
        carrierTrackingNumber:
          created.trackingNumber || prev.carrierTrackingNumber || null,
        spedireProReference:
          created.reference || prev.spedireProReference || null,
        spedireProCourier: created.courier || input.courier,
        spedireProLabelUrl: labelUrl || prev.spedireProLabelUrl || null,
        spedireProStatus: created.status || "created",
        updatedAt: nowIso,
        history: [
          {
            id: `sp-create-${Date.now()}`,
            status: nextStatus,
            title: `Spedizione creata su SpedirePRO (${
              created.courier || input.courier
            })`,
            description: created.trackingNumber
              ? `Tracking: ${created.trackingNumber} — Rif. SpedirePRO: ${
                  created.reference || "N/D"
                }`
              : `Riferimento SpedirePRO: ${
                  created.reference || "In elaborazione"
                }. Il tracking arriverà via webhook.`,
            timestamp: nowIso,
          },
          ...(prev.history || []),
        ],
      };
      list[idx] = updated;
      await saveCustomTrackingsList(list);
      revalidatePath("/admin/tracking");
      revalidatePath("/tracking");
      return {
        ok: true,
        reference: created.reference,
        trackingNumber: created.trackingNumber,
        labelUrl,
        carrier: mappedCarrier,
        updatedCustom: updated,
      };
    }
  }

  if (input.targetType === "website" && input.orderId) {
    const db = getDb();
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (order) {
      const metaMap = await getOrderTrackingMetaMap();
      const prevMeta = metaMap[String(input.orderId)];
      const prevHistory = prevMeta?.history || [
        {
          id: `ord-${input.orderId}-init`,
          status: "order_received" as DetailedTrackingStatus,
          title: "Ordine ricevuto",
          description: "Ordine registrato su Shop NFC Bitora.",
          timestamp: order.createdAt.toISOString(),
        },
      ];

      const nextHistory = [
        {
          id: `sp-create-${Date.now()}`,
          status: nextStatus,
          title: `Spedizione creata su SpedirePRO (${
            created.courier || input.courier
          })`,
          description: created.trackingNumber
            ? `Tracking: ${created.trackingNumber} — Rif. SpedirePRO: ${
                created.reference || "N/D"
              }`
            : `Riferimento SpedirePRO: ${
                created.reference || "In elaborazione"
              }. Il tracking arriverà via webhook.`,
          timestamp: nowIso,
        },
        ...prevHistory,
      ];

      const updatedMeta: OrderTrackingMeta = {
        orderId: input.orderId,
        trackingStatus: nextStatus,
        carrier:
          mappedCarrier !== "auto"
            ? mappedCarrier
            : prevMeta?.carrier || "auto",
        carrierTrackingNumber:
          created.trackingNumber ||
          prevMeta?.carrierTrackingNumber ||
          order.trackingNumber ||
          null,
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
          created.reference || prevMeta?.spedireProReference || null,
        spedireProCourier: created.courier || input.courier,
        spedireProLabelUrl: labelUrl || prevMeta?.spedireProLabelUrl || null,
        spedireProStatus: created.status || "created",
      };

      metaMap[String(input.orderId)] = updatedMeta;
      await saveOrderTrackingMetaMap(metaMap);

      const baseStatus = mapDetailedToBaseOrderStatus(nextStatus);
      await db
        .update(orders)
        .set({
          status: baseStatus,
          trackingNumber: updatedMeta.carrierTrackingNumber,
          trackingStatus: nextStatus,
          trackingCarrier: updatedMeta.carrier,
          trackingHistory: nextHistory as unknown as Record<string, unknown>[],
          updatedAt: new Date(),
        })
        .where(eq(orders.id, input.orderId));

      revalidatePath("/admin/orders");
      revalidatePath("/admin/tracking");
      revalidatePath("/tracking");

      return {
        ok: true,
        reference: created.reference,
        trackingNumber: updatedMeta.carrierTrackingNumber,
        labelUrl,
        carrier: updatedMeta.carrier,
        updatedMeta,
      };
    }
  }

  return {
    ok: true,
    reference: created.reference,
    trackingNumber: created.trackingNumber,
    labelUrl,
    carrier: mappedCarrier,
  };
}

export async function getAdminSpedireProLabelUrl(input: {
  reference: string;
  orderId?: number;
  customCode?: string;
}): Promise<{
  ok: boolean;
  url?: string;
  expire?: string | null;
  error?: string;
}> {
  await requireAdmin();
  const config = await getSpedireProConfig();
  if (!config.apiKey.trim()) {
    return {
      ok: false,
      error: "Chiave API SpedirePRO non configurata.",
    };
  }

  const res = await fetchSpedireProLabelUrl(config.apiKey, input.reference);
  if (res.ok && res.url) {
    if (input.orderId) {
      const metaMap = await getOrderTrackingMetaMap();
      const prev = metaMap[String(input.orderId)];
      if (prev) {
        prev.spedireProLabelUrl = res.url;
        await saveOrderTrackingMetaMap(metaMap);
      }
    } else if (input.customCode) {
      const list = await getCustomTrackingsList();
      const idx = list.findIndex(
        (c) => c.code.toUpperCase() === input.customCode!.trim().toUpperCase()
      );
      if (idx >= 0) {
        list[idx].spedireProLabelUrl = res.url;
        await saveCustomTrackingsList(list);
      }
    }
  }
  return res;
}

export async function syncAdminSpedireProShipment(input: {
  reference?: string;
  tracker?: string;
  orderReference?: string;
}): Promise<{
  ok: boolean;
  message: string;
  trackingNumber?: string | null;
  status?: string | null;
  labelUrl?: string | null;
}> {
  await requireAdmin();
  const config = await getSpedireProConfig();
  if (!config.apiKey.trim()) {
    return {
      ok: false,
      message: "Chiave API SpedirePRO non configurata.",
    };
  }

  const res = await fetchSpedireProShipment(config.apiKey, {
    reference: input.reference,
    tracker: input.tracker,
    orderReference: input.orderReference,
    merchantReference: input.orderReference,
  });

  if (!res.ok) {
    return {
      ok: false,
      message: res.error || "Impossibile recuperare la spedizione da SpedirePRO",
    };
  }

  const whRes = await processSpedireProWebhook({
    reference: res.reference || input.reference,
    order_reference: input.orderReference,
    merchant_reference: input.orderReference,
    tracker: res.trackingNumber || input.tracker,
    courier: res.courier,
    status: res.status,
    label_url: res.labelUrl,
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin/tracking");
  revalidatePath("/tracking");

  return {
    ok: true,
    message: whRes.matched
      ? `Spedizione sincronizzata da SpedirePRO (Stato: ${
          whRes.status || res.status || "aggiornato"
        })`
      : "Dati ricevuti da SpedirePRO",
    trackingNumber: res.trackingNumber,
    status: whRes.status || res.status,
    labelUrl: res.labelUrl,
  };
}
