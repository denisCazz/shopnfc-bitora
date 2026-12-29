/** Link con o senza schema: https://..., www..., dominio.tld/percorso */
const LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.[a-z]{2,}\/\S/i;

const SPAM_PATTERNS: RegExp[] = [
  /\b(grand|cash)\s+(prize|reward)s?\b/i,
  /\b(claim|redeem)\s+(your|the)\s+(\w+\s+)?(prize|reward|bonus|gift|winnings?)\b/i,
  /\byour\s+(entry|e-?mail|registration)\s+(has|is|was)\b.{0,60}\b(flagged|qualified|selected|eligible|granted)\b/i,
  /\b(telegra\.ph|graph\.org)\//i,
  /\bbacklinks?\b|\bguest\s*post/i,
  /\bseo\s+(services?|agency|expert|package)\b/i,
  /\b(bitcoin|forex|binance|casino|viagra|cialis|porn|escort)\b/i,
  /\[url=|<a\s+href|\[link=/i,
];

/** Motivo del blocco, o null. I link nelle note sono ammessi: qui si programmano URL sui tag. */
export function spamReason(name: string, texts: string[]): string | null {
  if (LINK.test(name)) return "url-in-name";
  const all = [name, ...texts].join("\n");
  const pattern = SPAM_PATTERNS.find((p) => p.test(all));
  return pattern ? `pattern:${pattern.source.slice(0, 30)}` : null;
}

/**
 * Nome da usare nei saluti delle email automatiche. Quelle email partono verso
 * un indirizzo scritto da chiunque: se il nome non sembra un nome torna vuoto.
 */
export function greetingName(name: string | null | undefined): string {
  const clean = (name ?? "").trim();
  const plausible = /^[\p{L}\p{M}'’ .-]{2,40}$/u.test(clean) && !/\.\p{L}/u.test(clean);
  return plausible && clean.split(/\s+/).length <= 4 ? clean : "";
}

const hits = new Map<string, number[]>();
const MAX_WINDOW_MS = 60 * 60_000;

/** True quando `key` ha già raggiunto `max` richieste negli ultimi `windowMs` (max 1 ora). */
export function isRateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5_000) {
    for (const [k, times] of hits) {
      if (!times.some((t) => now - t < MAX_WINDOW_MS)) hits.delete(k);
    }
  }
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export function ipFromHeaders(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}
