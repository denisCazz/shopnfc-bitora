import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  getSpedireProConfig,
  processSpedireProWebhook,
} from "@/lib/spedirepro-server";

/**
 * Endpoint Webhook ufficiale per SpedirePRO by Alsendo.
 *
 * Supporta:
 * - GET / HEAD / OPTIONS: risponde 200 OK con `{ status: "ok", error: 0, data: [] }`
 *   per superare il controllo `check-connection` del wizard di configurazione SpedirePRO.
 * - POST: riceve sia il `check-connection` iniziale sia gli eventi in tempo reale delle spedizioni
 *   (creazione etichetta, tracking number corriere, cambio stato in transito / in consegna / consegnato / giacenza).
 */

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      error: 0,
      data: [],
      service: "Shop NFC Bitora — SpedirePRO Webhook",
    },
    { status: 200 }
  );
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, X-Api-Key, X-Webhook-Secret",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const config = await getSpedireProConfig();

    // Se è stato impostato un webhookSecret opzionale e la richiesta passa un secret esplicito non corrispondente
    if (config.webhookSecret) {
      const urlSecret = req.nextUrl.searchParams.get("secret")?.trim();
      const headerSecret = req.headers.get("x-webhook-secret")?.trim();
      if (
        (urlSecret && urlSecret !== config.webhookSecret) ||
        (headerSecret && headerSecret !== config.webhookSecret)
      ) {
        return NextResponse.json(
          { error: 1, message: "Invalid webhook secret" },
          { status: 401 }
        );
      }
    }

    let rawBody: unknown = {};
    const text = await req.text();
    if (text && text.trim().length > 0) {
      try {
        rawBody = JSON.parse(text);
      } catch {
        // Fallback se SpedirePRO invia form-urlencoded
        const params = new URLSearchParams(text);
        rawBody = Object.fromEntries(params.entries());
      }
    }

    const result = await processSpedireProWebhook(rawBody);

    if (result.matched) {
      revalidatePath("/admin/orders");
      revalidatePath("/admin/tracking");
      revalidatePath("/admin/spedizioni");
      revalidatePath("/tracking");
    }

    return NextResponse.json(
      {
        status: "ok",
        error: 0,
        data: [],
        ...result,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[SpedirePRO Webhook Error]", err);
    // Ritorna comunque 200 OK con formato compatibile per non far disabilitare il bridge da SpedirePRO
    return NextResponse.json(
      {
        status: "ok",
        error: 0,
        data: [],
        warning: err instanceof Error ? err.message : "Errore interno webhook",
      },
      { status: 200 }
    );
  }
}
