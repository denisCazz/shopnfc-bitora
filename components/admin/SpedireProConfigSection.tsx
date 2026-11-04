"use client";

import { useState, useTransition } from "react";
import {
  Truck,
  KeyRound,
  Webhook,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
  Package,
  MapPin,
  Wallet,
  Activity,
} from "lucide-react";
import type {
  SpedireProConfig,
  SpedireProWebhookLogEntry,
} from "@/lib/spedirepro";
import {
  saveAdminSpedireProConfig,
  testAdminSpedireProConnection,
} from "@/app/admin/actions/spedirepro";

export function SpedireProConfigSection({
  initialConfig,
  initialLogs,
}: {
  initialConfig: SpedireProConfig;
  initialLogs: SpedireProWebhookLogEntry[];
}) {
  const [config, setConfig] = useState<SpedireProConfig>(() =>
    JSON.parse(JSON.stringify(initialConfig))
  );
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [testBanner, setTestBanner] = useState<{
    ok: boolean;
    message: string;
    walletCredits?: number | null;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://shopnfc.bitora.it";

  const primaryWebhookUrl = `${origin}/api/webhooks/spedirepro`;
  const aliasWebhookUrl = `${origin}/api/webhook`;

  function handleCopy(url: string) {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  }

  function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveAdminSpedireProConfig(config);
      setSaveBanner({ ok: res.ok, message: res.message });
      if (res.config) setConfig(res.config);
      setTimeout(() => setSaveBanner(null), 4000);
    });
  }

  function handleTestConnection() {
    startTransition(async () => {
      const res = await testAdminSpedireProConnection(config.apiKey);
      setTestBanner({
        ok: res.ok,
        message: res.message,
        walletCredits: res.walletCredits,
      });
    });
  }

  const inputClass =
    "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30";

  return (
    <div className="bg-surface border-2 border-accent/30 rounded-2xl overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-border bg-sky-50/60 dark:bg-sky-950/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
            <Truck className="w-5 h-5 text-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-foreground text-base">
                SpedirePRO by Alsendo — Integrazione API &amp; Webhook
              </h2>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  config.apiKey.trim()
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                }`}
              >
                {config.apiKey.trim()
                  ? "API Key Configurata"
                  : "In attesa di Chiave API"}
              </span>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Collega il tuo account SpedirePRO per ricevere gli eventi webhook in automatico, creare spedizioni e scaricare le etichette PDF.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveConfig} className="p-5 space-y-6">
        {/* STEP 1: WEBHOOK URL PER SPEDIREPRO */}
        <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/15 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
            <Webhook className="w-4 h-4" />
            Step 1 · Configurazione Webhook su SpedirePRO
          </div>
          <p className="text-xs text-foreground/85 leading-relaxed">
            Nel pannello <strong>SpedirePRO → Impostazioni → Integrazioni → API</strong>, alla domanda{" "}
            <em>&ldquo;Vuoi ricevere gli eventi relativi alle spedizioni tramite webhook?*&rdquo;</em> scegli{" "}
            <strong>Sì</strong>, incolla uno degli indirizzi qui sotto e clicca su{" "}
            <strong>Salva</strong> per sbloccare la tua Chiave API:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase text-muted">
                  URL Webhook Principale (Consigliato)
                </span>
                <code className="text-xs font-mono text-foreground truncate block">
                  {primaryWebhookUrl}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(primaryWebhookUrl)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover transition"
              >
                {copiedUrl === primaryWebhookUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copiato
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copia
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase text-muted">
                  URL Alias (formato standard /api/webhook)
                </span>
                <code className="text-xs font-mono text-foreground truncate block">
                  {aliasWebhookUrl}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(aliasWebhookUrl)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-hover transition"
              >
                {copiedUrl === aliasWebhookUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copiato
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-muted" />
                    Copia
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* STEP 2: API KEY & VERIFICA WALLET */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <KeyRound className="w-4 h-4 text-accent" />
            Step 2 · La tua Chiave API SpedirePRO
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-muted mb-1">
                Chiave API (Token generato da SpedirePRO)
              </label>
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, apiKey: e.target.value }))
                }
                placeholder="Incolla qui la chiave API di SpedirePRO..."
                className={`${inputClass} font-mono`}
              />
            </div>

            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-accent/40 bg-sky-50 dark:bg-sky-950/40 text-accent text-sm font-semibold hover:bg-sky-100 dark:hover:bg-sky-950/60 transition disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wallet className="w-4 h-4" />
              )}
              Verifica API &amp; Saldo Wallet
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={config.autoNotifyCustomer}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    autoNotifyCustomer: e.target.checked,
                  }))
                }
                className="rounded border-border text-accent"
              />
              Invia automaticamente email di aggiornamento stato al cliente quando SpedirePRO invia un evento webhook
            </label>
          </div>

          {testBanner && (
            <div
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
                testBanner.ok
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  : "bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800"
              }`}
            >
              {testBanner.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{testBanner.message}</span>
            </div>
          )}
        </div>

        {/* STEP 3: INDIRIZZO MITTENTE PREDEFINITO & COLLO STANDARD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-3 border-t border-border">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <MapPin className="w-4 h-4 text-accent" />
              Indirizzo Mittente Predefinito (Partenza Pacchi)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">
                  Nome / Referente *
                </label>
                <input
                  type="text"
                  value={config.sender.name}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, name: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Azienda
                </label>
                <input
                  type="text"
                  value={config.sender.company || ""}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, company: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted mb-1">
                  Indirizzo e Numero Civico *
                </label>
                <input
                  type="text"
                  value={config.sender.street}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, street: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Città *</label>
                <input
                  type="text"
                  value={config.sender.city}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, city: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-muted mb-1">CAP *</label>
                  <input
                    type="text"
                    value={config.sender.postcode}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        sender: { ...c.sender, postcode: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Prov *</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={config.sender.province}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        sender: {
                          ...c.sender,
                          province: e.target.value.toUpperCase(),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Naz *</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={config.sender.country}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        sender: {
                          ...c.sender,
                          country: e.target.value.toUpperCase(),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Telefono Mittente *
                </label>
                <input
                  type="text"
                  value={config.sender.phone}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, phone: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Email Mittente *
                </label>
                <input
                  type="email"
                  value={config.sender.email}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sender: { ...c.sender, email: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <Package className="w-4 h-4 text-accent" />
              Collo Predefinito NFC
            </div>
            <p className="text-xs text-muted">
              Valori precompilati quando crei una spedizione da Admin → Tracking (modificabili per singolo ordine).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">
                  Larghezza (cm)
                </label>
                <input
                  type="number"
                  min="1"
                  value={config.defaultPackage.width}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      defaultPackage: {
                        ...c.defaultPackage,
                        width: Number(e.target.value) || 20,
                      },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Altezza (cm)
                </label>
                <input
                  type="number"
                  min="1"
                  value={config.defaultPackage.height}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      defaultPackage: {
                        ...c.defaultPackage,
                        height: Number(e.target.value) || 15,
                      },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Profondità (cm)
                </label>
                <input
                  type="number"
                  min="1"
                  value={config.defaultPackage.depth}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      defaultPackage: {
                        ...c.defaultPackage,
                        depth: Number(e.target.value) || 5,
                      },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={config.defaultPackage.weight}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      defaultPackage: {
                        ...c.defaultPackage,
                        weight: Number(e.target.value) || 0.5,
                      },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div>
            {saveBanner && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  saveBanner.ok ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {saveBanner.ok ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                {saveBanner.message}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Salva Configurazione SpedirePRO
          </button>
        </div>
      </form>

      {/* Recent Webhook Logs */}
      {initialLogs.length > 0 && (
        <div className="border-t border-border px-5 py-4 bg-stone-50/50 dark:bg-stone-900/20 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
            <Activity className="w-3.5 h-3.5 text-accent" />
            Ultimi eventi Webhook ricevuti da SpedirePRO ({initialLogs.length})
          </div>
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {initialLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg border border-border bg-surface px-3 py-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      log.isPing
                        ? "bg-sky-500"
                        : log.matched
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                    }`}
                  />
                  <span className="truncate text-foreground font-medium">
                    {log.summary}
                  </span>
                </div>
                <span className="text-[11px] text-muted font-mono shrink-0">
                  {new Date(log.receivedAt).toLocaleString("it-IT")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
