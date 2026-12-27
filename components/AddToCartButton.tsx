"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import { minQuantityForProduct } from "@/lib/min-quantity";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import QuantityStepper from "@/components/QuantityStepper";
import VolumeTierHint from "@/components/product/VolumeTierHint";
import NfcProgrammingChoice, { type NfcMode } from "@/components/product/NfcProgrammingChoice";
import OrderSummary from "@/components/product/OrderSummary";
import { freeShippingQuantity, isVolumeEligible, orderBreakdown } from "@/lib/volume-pricing";

export default function AddToCartButton({
  product,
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
    categorySlug: string;
    price: number;
    image: string | null;
    weight?: number | null;
    stockQuantity?: number;
    minQuantity?: number;
  };
  /** Spedizione Italia, IVA inclusa. */
  shippingFrom: number;
  showBuyNow?: boolean;
}) {
  const { addItem, openCart } = useCart();
  const { t, locale } = useLocale();
  const { dealerDiscount } = useUser();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const minQuantity = minQuantityForProduct(product.minQuantity, product);
  const [quantity, setQuantity] = useState(minQuantity);
  const [nfcMode, setNfcMode] = useState<NfcMode>("virgin");
  const [nfcPayload, setNfcPayload] = useState("");

  const outOfStock = product.stockQuantity !== undefined && product.stockQuantity <= 0;
  const isReaderCategory = product.categorySlug === "lettori-nfc";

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

  const finalPrice = dealerDiscount
    ? product.price * (1 - dealerDiscount / 100)
    : product.price;

  const volumeEligible = isVolumeEligible(minQuantity, Boolean(dealerDiscount));
  const rule = { goodsUnit: finalPrice, volumeEligible };
  const order = orderBreakdown({ ...rule, quantity, shippingFrom });

  const maxQuantity =
    product.stockQuantity && product.stockQuantity >= minQuantity
      ? product.stockQuantity
      : undefined;

  function addToCart() {
    if (outOfStock) return false;
    const trimmedPayload = nfcPayload.trim();
    const lineKey =
      !isReaderCategory && nfcMode === "programmed"
        ? `nfc:prog:${trimmedPayload.slice(0, 40) || "tbd"}`
        : undefined;
    const lineNotes =
      !isReaderCategory && nfcMode === "programmed"
        ? trimmedPayload
          ? `Programmazione NFC: ${trimmedPayload}`
          : "Programmazione NFC richiesta (dati da inviare)"
        : null;

    addItem(
      {
        ...product,
        name: localizedName,
        price: finalPrice,
        minQuantity,
        lineKey,
        lineNotes,
      },
      quantity
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    return true;
  }

  function handleAddToCart() {
    if (addToCart()) {
      openCart();
    }
  }

  function handleBuyNow() {
    if (outOfStock) return;
    if (addToCart()) {
      router.push("/checkout");
    }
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
        {!isReaderCategory && (
          <section className="space-y-3">
            <h2 className="flex items-baseline justify-between gap-3 text-lg font-bold text-foreground">
              Programmazione chip NFC
              <span className="font-sans text-sm font-semibold text-emerald-700 dark:text-emerald-300">Inclusa nel prezzo</span>
            </h2>
            <NfcProgrammingChoice mode={nfcMode} payload={nfcPayload} onMode={setNfcMode} onPayload={setNfcPayload} />
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">{t("product.qty_label")}</h2>
          {volumeEligible && (
            <VolumeTierHint
              unitPrice={finalPrice}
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
        onAdd={handleAddToCart}
        onBuyNow={showBuyNow ? handleBuyNow : undefined}
      />
    </div>
  );
}
