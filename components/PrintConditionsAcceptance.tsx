"use client";

import { ChevronDown, ShieldCheck } from "lucide-react";
import { useLocale } from "@/lib/locale-context";

export default function PrintConditionsAcceptance({
  checked,
  onChange,
  id = "print-terms",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}) {
  const { t } = useLocale();

  return (
    <div className="space-y-3">
      {/* Rassicurazione: la preview arriva prima della produzione */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-3.5 py-3 text-xs text-emerald-950 dark:text-emerald-100">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-bold">{t("print.preview_promise_title")}</p>
            <p>{t("print.preview_promise_body")}</p>
          </div>
        </div>
      </div>

      {/* Condizioni complete (testo legale invariato), chiuse di default */}
      <details className="group rounded-xl border border-border bg-background/60 text-xs text-foreground">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 font-semibold text-sm [&::-webkit-details-marker]:hidden">
          {t("print.conditions_details_toggle")}
          <ChevronDown className="w-4 h-4 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="max-h-64 overflow-y-auto border-t border-border px-4 py-3 leading-relaxed space-y-2 text-muted">
          <p className="font-semibold text-foreground">{t("print.supplier_approval_title")}</p>
          <p>{t("print.supplier_approval_body")}</p>
          <p className="font-semibold text-foreground">{t("print.conditions_title")}</p>
          <p>{t("print.conditions_default")}</p>
          <p>{t("print.conditions_black")}</p>
          <p>{t("print.conditions_color")}</p>
          <p>{t("print.conditions_offset")}</p>
          <p className="font-semibold text-foreground">{t("print.conditions_file_title")}</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>{t("print.conditions_file_formats")}</li>
            <li>{t("print.conditions_file_bleed")}</li>
            <li>{t("print.conditions_file_safe")}</li>
            <li>{t("print.conditions_file_marks")}</li>
            <li>{t("print.conditions_file_color")}</li>
          </ul>
          <p>{t("print.conditions_design")}</p>
          <p>{t("print.conditions_supplier_clause")}</p>
          <p>{t("print.conditions_liability")}</p>
          <p className="italic">{t("print.conditions_accept")}</p>
        </div>
      </details>

      <label htmlFor={id} className="flex items-start gap-2.5 text-sm text-foreground cursor-pointer">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-sky-600"
        />
        <span>{t("print.conditions_accept_short")}</span>
      </label>
    </div>
  );
}
