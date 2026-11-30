/**
 * Passa le richieste di preventivo all'AI Caller di Bitora (caller.bitora.it):
 * notifica immediata a Denis e richiamata del cliente entro pochi minuti.
 * Si attiva solo con CALLER_INBOUND_URL e CALLER_INBOUND_TOKEN; un errore qui
 * non blocca mai la richiesta del cliente.
 */
export type CallerInboundLead = {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  topic?: string;
  message?: string;
  details?: Record<string, string | number | undefined>;
  locale?: string;
};

export async function sendToCaller(lead: CallerInboundLead): Promise<void> {
  const url = process.env.CALLER_INBOUND_URL?.trim();
  const token = process.env.CALLER_INBOUND_TOKEN?.trim();
  if (!url || !token) return;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        source: "shop",
        ...lead,
        // Il bot parla italiano: per i clienti stranieri solo la notifica, niente chiamata.
        phone: !lead.locale || lead.locale === "it" ? lead.phone : "",
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("AI Caller: richiesta non accettata", res.status);
  } catch (error) {
    console.error("AI Caller non raggiungibile:", error);
  }
}
