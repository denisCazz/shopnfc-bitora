"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { clampOrderQuantity, minQuantityForProduct } from "@/lib/min-quantity";
import QuantityStepper from "@/components/QuantityStepper";
import VolumeTierHint from "@/components/product/VolumeTierHint";
import { freeShippingQuantity, isVolumeEligible, orderBreakdown } from "@/lib/volume-pricing";
import NfcProgrammingChoice, { type NfcMode } from "@/components/product/NfcProgrammingChoice";
import OrderSummary from "@/components/product/OrderSummary";
import CardLogoPreview from "@/components/product/CardLogoPreview";
import PrintConditionsAcceptance from "@/components/PrintConditionsAcceptance";
import {
  DEFAULT_PRINT_PRICES,
  parsePrintOption,
  printOptionLineKey,
  printSurcharge,
  type PrintOption,
  type PrintPrices,
} from "@/lib/print-options";
import { roundMoney } from "@/lib/pricing";

const OPTION_KEYS: { value: PrintOption; label: string; hint: string }[] = [
  { value: "none", label: "print.option_none", hint: "print.option_none_hint" },
  { value: "black", label: "print.option_black", hint: "print.option_black_hint" },
  { value: "color1", label: "print.option_color1", hint: "print.option_color1_hint" },
  { value: "color2", label: "print.option_color2", hint: "print.option_color2_hint" },
];

export default function PrintOptionsCartSection({
  product,
  printPrices = DEFAULT_PRINT_PRICES,
  shippingFrom,
  showBuyNow = false,
}: {
  product: {
    id: number;
    name: string;
    name_it?: string;
    name_en?: string;
    name_fr?: string;
    name_es?: string;
    slug: string;
    sku?: string | null;
    price: number;
    image: string | null;
    weight?: number | null;
    stockQuantity?: number;
    minQuantity?: number;
  };
  printPrices?: PrintPrices;
  /** Spedizione Italia, IVA inclusa. */
  shippingFrom: number;
  showBuyNow?: boolean;
}) {
  const { addItem, openCart } = useCart();
  const { t, locale } = useLocale();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const { dealerDiscount } = useUser();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [printOption, setPrintOption] = useState<PrintOption>("none");
  const [printTermsAccepted, setPrintTermsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minQuantity = minQuantityForProduct(product.minQuantity, product);
  const [quantity, setQuantity] = useState(minQuantity);
  const [nfcMode, setNfcMode] = useState<NfcMode>("virgin");
  const [nfcPayload, setNfcPayload] = useState("");

  const outOfStock = product.stockQuantity !== undefined && product.stockQuantity <= 0;
  const needsPrint = printOption !== "none";
  const surcharge = printSurcharge(printOption, printPrices);

  const localizedName =
    (locale !== "it" &&
      (product[
        `name_${locale}` as keyof Pick<
          typeof product,
          "name_it" | "name_en" | "name_fr" | "name_es"
        >
      ] as string | undefined)) ||
    product.name_it ||
    product.name;

  const productPrice = dealerDiscount
    ? roundMoney(product.price * (1 - dealerDiscount / 100))
    : product.price;
  const unitPrice = roundMoney(productPrice + surcharge);
  const volumeEligible = isVolumeEligible(minQuantity, Boolean(dealerDiscount));
  const rule = { goodsUnit: productPrice, printSurcharge: surcharge, volumeEligible };
  const order = orderBreakdown({ ...rule, quantity, shippingFrom });

  const maxQuantity =
    product.stockQuantity && product.stockQuantity >= minQuantity
      ? product.stockQuantity
      : undefined;

  // Arrivo dal listino in home: ?qta=50&stampa=color1 riprende la scelta già fatta
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qty = Number.parseInt(params.get("qta") ?? "", 10);
    if (Number.isFinite(qty)) setQuantity(clampOrderQuantity(qty, minQuantity, maxQuantity));
    if (params.has("stampa")) setPrintOption(parsePrintOption(params.get("stampa")));
  }, [minQuantity, maxQuantity]);

  const lineNotes = useMemo(() => {
    const parts: string[] = [];
    if (printOption !== "none") {
      parts.push(t(OPTION_KEYS.find((o) => o.value === printOption)?.label ?? "print.option_none"));
    }
    if (nfcMode === "programmed") {
      const trimmed = nfcPayload.trim();
      parts.push(trimmed ? `Programmazione NFC: ${trimmed}` : "Programmazione NFC richiesta");
    }
    return parts.length > 0 ? parts.join(" · ") : null;
  }, [printOption, nfcMode, nfcPayload, t]);

  function addToCart() {
    if (outOfStock) return false;
    if (needsPrint && !printTermsAccepted) {
      setError(t("print.conditions_required"));
      const terms = document.getElementById("print-terms");
      terms?.scrollIntoView({ behavior: "smooth", block: "center" });
      terms?.focus({ preventScroll: true });
      return false;
    }
    setError(null);
    const nfcKey =
      nfcMode === "programmed" ? `:nfc:${nfcPayload.trim().slice(0, 30) || "tbd"}` : "";
    addItem(
      {
        ...product,
        name: localizedName,
        price: unitPrice,
        minQuantity,
        lineKey: `${printOptionLineKey(printOption)}${nfcKey}`,
        lineNotes,
        printOption,
        printSurcharge: surcharge,
      },
      quantity
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    return true;
  }

  function handleAddToCart() {
    if (addToCart()) openCart();
  }

  function handleBuyNow() {
    if (!addToCart()) return;
    router.push("/checkout");
  }

  if (outOfStock) {
    return (
      <button
        disabled
        className="flex-1 py-3 px-3 text-sm rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-500 dark:text-stone-400 font-semibold cursor-not-allowed flex items-center justify-center gap-2"
      >
        {t("product.out_of_stock")}
      </button>
    );
  }

  return (
    <div className="w-full">
      <div className="space-y-6 pb-5">
        <section className="space-y-3">
          <StepTitle n={1}>{t("print.option_title")}</StepTitle>
          <CardLogoPreview slug={product.slug} printOption={printOption} />
          <div className="space-y-2">
            {OPTION_KEYS.map((opt) => {
              const extra = printSurcharge(opt.value, printPrices);
              const selected = printOption === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border-2 px-3 py-2.5 transition-colors ${
                    selected ? "border-accent bg-accent-soft" : "border-border hover:border-border-hover"
                  }`}
                >
                  <span className="flex min-w-0 items-start gap-2.5">
                    <input
                      type="radio"
                      name="printOption"
                      className="mt-1 accent-accent"
                      checked={selected}
                      onChange={() => {
                        const next = parsePrintOption(opt.value);
                        setPrintOption(next);
                        if (next === "none") {
                          setPrintTermsAccepted(false);
                          setError(null);
                        }
                      }}
                    />
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{t(opt.label)}</span>
                      <span className="mt-0.5 block text-xs text-muted">{t(opt.hint)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                    {extra > 0 ? `+${formatCatalogPrice(extra)}` : t("print.option_included")}
                  </span>
                </label>
              );
            })}
          </div>
          {needsPrint && (
            <PrintConditionsAcceptance
              checked={printTermsAccepted}
              onChange={(v) => {
                setPrintTermsAccepted(v);
                if (v) setError(null);
              }}
            />
          )}
          {needsPrint && (
            <Link
              href={`/assistente?prodotto=${encodeURIComponent(product.slug)}&formato=card`}
              className="inline-block text-sm font-semibold text-accent underline underline-offset-4"
            >
              {t("print.preview_link")}
            </Link>
          )}
        </section>

        <section className="space-y-3">
          <StepTitle n={2} aside="Inclusa nel prezzo">Programmazione chip NFC</StepTitle>
          <NfcProgrammingChoice mode={nfcMode} payload={nfcPayload} onMode={setNfcMode} onPayload={setNfcPayload} feminine />
        </section>

        <section className="space-y-3">
          <StepTitle n={3}>{t("product.qty_label")}</StepTitle>
          {volumeEligible && (
            <VolumeTierHint
              unitPrice={unitPrice}
              printSurcharge={surcharge}
              quantity={quantity}
              min={minQuantity}
              max={maxQuantity}
              onSelect={setQuantity}
              format={formatCatalogPrice}
            />
          )}
          <QuantityStepper
            value={quantity}
            min={minQuantity}
            max={maxQuantity}
            onChange={setQuantity}
            unit="pz"
            showQuickChips={!volumeEligible}
          />
        </section>
      </div>

      <OrderSummary
        quantity={quantity}
        unit={order.unit}
        fullUnit={order.fullUnit}
        subtotal={order.subtotal}
        shipping={order.shipping}
        freeShippingQty={freeShippingQuantity({ ...rule, minQuantity, maxQuantity })}
        onQuantity={setQuantity}
        added={added}
        error={error}
        onAdd={handleAddToCart}
        onBuyNow={showBuyNow ? handleBuyNow : undefined}
      />
    </div>
  );
}

function StepTitle({ n, aside, children }: { n: number; aside?: string; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2.5 text-lg font-bold text-foreground">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-extrabold text-white dark:bg-signal dark:text-ink">
        {n}
      </span>
      {children}
      {aside && <span className="ml-auto font-sans text-sm font-semibold text-emerald-700 dark:text-emerald-300">{aside}</span>}
    </h2>
  );
}
