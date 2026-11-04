"use client";

import { useState, useTransition } from "react";
import {
  Truck,
  X,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileDown,
  RefreshCw,
  Package,
  MapPin,
} from "lucide-react";
import type {
  SpedireProAddress,
  SpedireProCourierQuote,
  SpedireProPackage,
} from "@/lib/spedirepro";
import {
  createAdminSpedireProShipment,
  getAdminSpedireProLabelUrl,
  getAdminSpedireProQuotes,
  syncAdminSpedireProShipment,
} from "@/app/admin/actions/spedirepro";
import type {
  CustomTrackingRecord,
  OrderTrackingMeta,
} from "@/lib/tracking";

export interface SpedireProModalTarget {
  targetType: "website" | "custom";
  orderId?: number;
  customCode?: string;
  displayCode: string;
  initialReceiver: SpedireProAddress;
  initialPackage?: SpedireProPackage;
  existingReference?: string | null;
  existingTrackingNumber?: string | null;
  existingLabelUrl?: string | null;
  existingCourier?: string | null;
  itemsSummary?: string;
}

export function SpedireProShipmentModal({
  target,
  onClose,
  onUpdatedWebsite,
  onUpdatedCustom,
}: {
  target: SpedireProModalTarget;
  onClose: () => void;
  onUpdatedWebsite?: (
    updatedMeta: OrderTrackingMeta,
    trackingNumber: string | null
  ) => void;
  onUpdatedCustom?: (updatedCustom: CustomTrackingRecord) => void;
}) {
  const [receiver, setReceiver] = useState<SpedireProAddress>(
    target.initialReceiver
  );
  const [pkg, setPkg] = useState<SpedireProPackage>(
    target.initialPackage || { width: 20, height: 15, depth: 5, weight: 0.5 }
  );
  const [quotes, setQuotes] = useState<SpedireProCourierQuote[]>([]);
  const [selectedCourier, setSelectedCourier] = useState<string>(
    target.existingCourier || ""
  );
  const [manualCourierAlias, setManualCourierAlias] = useState<string>("");
  const [reference, setReference] = useState<string | null>(
    target.existingReference || null
  );
  const [trackingNumber, setTrackingNumber] = useState<string | null>(
    target.existingTrackingNumber || null
  );
  const [labelUrl, setLabelUrl] = useState<string | null>(
    target.existingLabelUrl || null
  );
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleFetchQuotes() {
    setFeedback(null);
    startTransition(async () => {
      const res = await getAdminSpedireProQuotes({
        to: receiver,
        packages: [pkg],
      });
      if (!res.ok) {
        setFeedback({
          ok: false,
          message:
            res.error ||
            "Impossibile ottenere le tariffe da SpedirePRO. Verifica indirizzo e Chiave API.",
        });
        return;
      }
      setQuotes(res.quotes);
      if (res.quotes.length > 0 && !selectedCourier) {
        setSelectedCourier(res.quotes[0].alias);
      }
      if (res.quotes.length === 0) {
        setFeedback({
          ok: false,
          message:
            "Nessun corriere restituito per questa tratta. Puoi comunque inserire l'alias corriere manualmente.",
        });
      }
    });
  }

  function handleCreateShipment() {
    const courierToUse = (manualCourierAlias.trim() || selectedCourier).trim();
    if (!courierToUse) {
      setFeedback({
        ok: false,
        message: "Seleziona prima un corriere o calcola le tariffe.",
      });
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      const res = await createAdminSpedireProShipment({
        targetType: target.targetType,
        orderId: target.orderId,
        customCode: target.customCode,
        courier: courierToUse,
        to: receiver,
        packages: [pkg],
        contentDescription: target.itemsSummary || "Supporti NFC",
      });

      if (!res.ok) {
        setFeedback({
          ok: false,
          message: res.error || "Errore durante la creazione della spedizione.",
        });
        return;
      }

      if (res.reference) setReference(res.reference);
      if (res.trackingNumber) setTrackingNumber(res.trackingNumber);
      if (res.labelUrl) setLabelUrl(res.labelUrl);

      if (res.updatedMeta && onUpdatedWebsite) {
        onUpdatedWebsite(res.updatedMeta, res.trackingNumber || null);
      }
      if (res.updatedCustom && onUpdatedCustom) {
        onUpdatedCustom(res.updatedCustom);
      }

      setFeedback({
        ok: true,
        message: `Spedizione creata con successo su SpedirePRO! ${
          res.reference ? `(Rif: ${res.reference})` : ""
        }`,
      });
    });
  }

  function handleDownloadLabel() {
    if (!reference) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await getAdminSpedireProLabelUrl({
        reference,
        orderId: target.orderId,
        customCode: target.customCode,
      });
      if (!res.ok || !res.url) {
        setFeedback({
          ok: false,
          message:
            res.error ||
            "Etichetta PDF non ancora pronta. SpedirePRO la invierà anche via webhook appena generata.",
        });
        return;
      }
      setLabelUrl(res.url);
      if (typeof window !== "undefined") {
        window.open(res.url, "_blank", "noopener,noreferrer");
      }
    });
  }

  function handleSyncStatus() {
    setFeedback(null);
    startTransition(async () => {
      const res = await syncAdminSpedireProShipment({
        reference: reference || undefined,
        tracker: trackingNumber || undefined,
        orderReference: target.displayCode,
      });
      setFeedback({ ok: res.ok, message: res.message });
      if (res.trackingNumber) setTrackingNumber(res.trackingNumber);
      if (res.labelUrl) setLabelUrl(res.labelUrl);
    });
  }

  const inputClass =
    "w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center">
              <Truck className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                SpedirePRO · Ordine {target.displayCode}
              </h3>
              <p className="text-xs text-muted">
                Calcola le tariffe, crea la spedizione su SpedirePRO e scarica la lettera di vettura PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-hover text-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing Shipment Status Bar if already created */}
        {(reference || labelUrl) && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Spedizione SpedirePRO Attiva
              </div>
              <div className="text-emerald-800/90 dark:text-emerald-300/90 font-mono">
                {reference && <span>Rif: {reference}</span>}
                {trackingNumber && <span className="ml-3">LDV: {trackingNumber}</span>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {labelUrl ? (
                <a
                  href={labelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Apri Etichetta PDF
                </a>
              ) : (
                reference && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleDownloadLabel}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Scarica Etichetta PDF
                  </button>
                )
              )}

              <button
                type="button"
                disabled={isPending}
                onClick={handleSyncStatus}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-hover transition disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sincronizza Stato
              </button>
            </div>
          </div>
        )}

        {/* Destinatario */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
            <MapPin className="w-3.5 h-3.5 text-accent" />
            Dati Destinatario
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Nome e Cognome *
              </label>
              <input
                type="text"
                value={receiver.name}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, name: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Azienda (opzionale)
              </label>
              <input
                type="text"
                value={receiver.company || ""}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, company: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-muted mb-0.5">
                Indirizzo completo (Via e Civico) *
              </label>
              <input
                type="text"
                value={receiver.street}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, street: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Città *
              </label>
              <input
                type="text"
                value={receiver.city}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, city: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-muted mb-0.5">
                  CAP *
                </label>
                <input
                  type="text"
                  value={receiver.postcode}
                  onChange={(e) =>
                    setReceiver((r) => ({ ...r, postcode: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-0.5">
                  Prov *
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={receiver.province}
                  onChange={(e) =>
                    setReceiver((r) => ({
                      ...r,
                      province: e.target.value.toUpperCase(),
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-0.5">
                  Nazione *
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={receiver.country}
                  onChange={(e) =>
                    setReceiver((r) => ({
                      ...r,
                      country: e.target.value.toUpperCase(),
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Telefono Destinatario *
              </label>
              <input
                type="text"
                value={receiver.phone}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, phone: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Email Destinatario
              </label>
              <input
                type="email"
                value={receiver.email}
                onChange={(e) =>
                  setReceiver((r) => ({ ...r, email: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Dimensioni e Peso Collo */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
              <Package className="w-3.5 h-3.5 text-accent" />
              Dimensioni e Peso Collo
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={handleFetchQuotes}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-accent/40 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-sky-100 transition disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Calcola Tariffe Corrieri SpedirePRO
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Largh. (cm)
              </label>
              <input
                type="number"
                min="1"
                value={pkg.width}
                onChange={(e) =>
                  setPkg((p) => ({ ...p, width: Number(e.target.value) || 20 }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Alt. (cm)
              </label>
              <input
                type="number"
                min="1"
                value={pkg.height}
                onChange={(e) =>
                  setPkg((p) => ({
                    ...p,
                    height: Number(e.target.value) || 15,
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Prof. (cm)
              </label>
              <input
                type="number"
                min="1"
                value={pkg.depth}
                onChange={(e) =>
                  setPkg((p) => ({ ...p, depth: Number(e.target.value) || 5 }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] text-muted mb-0.5">
                Peso (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={pkg.weight}
                onChange={(e) =>
                  setPkg((p) => ({
                    ...p,
                    weight: Number(e.target.value) || 0.5,
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Selezione Corriere / Quotazioni */}
        <div className="space-y-2.5 pt-2 border-t border-border">
          <label className="block text-xs font-bold uppercase tracking-wider text-muted">
            Scelta Corriere SpedirePRO
          </label>

          {quotes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quotes.map((q) => {
                const isSelected = selectedCourier === q.alias;
                return (
                  <button
                    key={q.alias}
                    type="button"
                    onClick={() => {
                      setSelectedCourier(q.alias);
                      setManualCourierAlias("");
                    }}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-accent bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-accent/30"
                        : "border-border bg-background hover:border-accent/40"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-foreground">
                        {q.courierName}
                      </div>
                      <div className="text-[11px] text-muted font-mono">
                        {q.serviceName || q.alias}
                        {q.deliveryDays ? ` · ${q.deliveryDays}` : ""}
                      </div>
                    </div>
                    <div className="text-sm font-extrabold text-accent">
                      € {q.price.toFixed(2)}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-muted">
              Clicca su <strong>&ldquo;Calcola Tariffe Corrieri SpedirePRO&rdquo;</strong> per confrontare i prezzi live, oppure inserisci direttamente l&apos;alias corriere abilitato sul tuo account:
            </div>
          )}

          <div>
            <input
              type="text"
              value={manualCourierAlias}
              onChange={(e) => setManualCourierAlias(e.target.value)}
              placeholder="Alias corriere manuale opzionale (es. BRT_IT, SDA, UPS_STD, Poste...)"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted hover:text-foreground"
          >
            Chiudi
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleCreateShipment}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Truck className="w-4 h-4" />
            )}
            Crea Spedizione &amp; Genera Etichetta su SpedirePRO
          </button>
        </div>
      </div>
    </div>
  );
}
