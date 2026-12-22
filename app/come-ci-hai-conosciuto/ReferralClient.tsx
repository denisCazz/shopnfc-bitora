"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import { REFERRAL_SOURCES, type ReferralSourceId } from "@/lib/referral-sources";

export default function ReferralClient({ quoteRef }: { quoteRef: string }) {
  const [source, setSource] = useState<ReferralSourceId | null>(null);
  const [detail, setDetail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function submit() {
    if (!source) return;
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/come-ci-hai-conosciuto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, detail, rif: quoteRef }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Invio non riuscito.");
      }
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invio non riuscito.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center space-y-4">
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
        <h1 className="text-xl font-bold text-foreground">Grazie!</h1>
        <p className="text-sm text-muted">La tua risposta ci aiuta a capire dove farci trovare.</p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <a
            href="/recensione"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition"
          >
            <Star className="w-4 h-4" />
            Lascia una recensione
          </a>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-surface-hover transition"
          >
            Vai allo shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Come ci hai conosciuto?</h1>
        <p className="text-sm text-muted mt-1">
          Un clic e hai finito{quoteRef ? ` · preventivo ${quoteRef}` : ""}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {REFERRAL_SOURCES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSource(s.id)}
            className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition ${
              source === s.id
                ? "border-accent bg-sky-50 dark:bg-sky-950/30 text-accent"
                : "border-border bg-background text-foreground hover:border-accent/50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {(source === "altro" || source === "passaparola" || source === "evento") && (
        <input
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          maxLength={300}
          placeholder={
            source === "passaparola" ? "Chi ti ha parlato di noi? (facoltativo)" : "Raccontaci (facoltativo)"
          }
          className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="button"
        disabled={!source || state === "sending"}
        onClick={submit}
        className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition disabled:opacity-50"
      >
        {state === "sending" && <Loader2 className="w-4 h-4 animate-spin" />}
        Invia
      </button>
    </div>
  );
}
