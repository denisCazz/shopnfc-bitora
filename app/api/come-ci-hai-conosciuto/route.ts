import { NextRequest, NextResponse } from "next/server";
import { sendReferralSourceEmail } from "@/lib/email";
import { REFERRAL_SOURCES } from "@/lib/referral-sources";

const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;
const hitsByIp = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hitsByIp.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hitsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  hitsByIp.set(ip, recent);
  return false;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Troppe risposte, riprova più tardi." }, { status: 429 });
  }

  let body: { source?: unknown; detail?: unknown; rif?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  }

  const source = REFERRAL_SOURCES.find((s) => s.id === body.source);
  if (!source) {
    return NextResponse.json({ error: "Scegli una delle opzioni." }, { status: 400 });
  }
  const detail = typeof body.detail === "string" ? body.detail.trim().slice(0, 300) : "";
  const rif = typeof body.rif === "string" ? body.rif.trim().slice(0, 60) : "";

  await sendReferralSourceEmail({ source: source.label, detail, quoteRef: rif });
  return NextResponse.json({ ok: true });
}
