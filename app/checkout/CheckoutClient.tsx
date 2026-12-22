"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Truck,
  Lock,
  Trash2,
  Loader2,
  CreditCard,
  User,
  Building2,
  ImageIcon,
  TicketPercent,
} from "lucide-react";
import { useCart, cartLineId } from "@/lib/cart-context";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import {
  euVatCountryPrefix,
  italianVatIncludedOnProducts,
  isValidItalianPartitaIva,
} from "@/lib/italian-vat";
import { chargedItalianVat, grossToNetItalianVat } from "@/lib/catalog-display-price";
import type { EuropeShippingMethod } from "@/lib/shipping";
import AddressAutocomplete from "@/components/AddressAutocomplete";
import CustomGraphicUploader from "@/components/CustomGraphicUploader";
import CheckoutProgress from "@/components/CheckoutProgress";
import PrintConditionsAcceptance from "@/components/PrintConditionsAcceptance";
import type { AddressSuggestion } from "@/lib/address-search";
import { parsePrintOption } from "@/lib/print-options";
import { isBelowMinQuantity } from "@/lib/min-quantity";
import FreeQuantityInput from "@/components/FreeQuantityInput";
import { computeDiscountAmount } from "@/lib/discount";
import {
  FREE_SHIPPING_THRESHOLD,
  FREE_SHIPPING_ZONES,
  qualifiesForFreeShipping,
} from "@/lib/volume-pricing";
import type { ShippingZone } from "@/lib/shipping";
import { SITE } from "@/lib/site";
import { savePendingPurchase, trackEvent } from "@/lib/analytics";
import type { DiscountType } from "@/lib/types";

const DISCOUNT_ERROR_KEYS: Record<string, string> = {
  invalid: "checkout.discount.invalid",
  inactive: "checkout.discount.inactive",
  expired: "checkout.discount.expired",
  not_started: "checkout.discount.not_started",
  exhausted: "checkout.discount.exhausted",
  min_order: "checkout.discount.min_order",
};

type AppliedDiscount = {
  code: string;
  type: DiscountType;
  value: number;
  minOrderAmount: number | null;
};

const STRIPE_RETURN_ERROR_KEYS: Record<string, string> = {
  stripe_cancelled: "checkout.stripe_cancelled",
  stripe_failed: "checkout.stripe_failed",
};

const COUNTRIES = [
  "Italia",
  "Austria",
  "Belgio",
  "Bulgaria",
  "Croazia",
  "Danimarca",
  "Estonia",
  "Finlandia",
  "Francia",
  "Germania",
  "Grecia",
  "Irlanda",
  "Lettonia",
  "Lituania",
  "Lussemburgo",
  "Malta",
  "Paesi Bassi",
  "Polonia",
  "Portogallo",
  "Repubblica Ceca",
  "Romania",
  "Slovacchia",
  "Slovenia",
  "Spagna",
  "Svezia",
  "Ungheria",
  "Regno Unito",
  "Svizzera",
];

const COUNTRY_TO_NAME: Record<string, string> = {
  IT: "Italia",
  AT: "Austria",
  BE: "Belgio",
  BG: "Bulgaria",
  HR: "Croazia",
  DK: "Danimarca",
  EE: "Estonia",
  FI: "Finlandia",
  FR: "Francia",
  DE: "Germania",
  GR: "Grecia",
  IE: "Irlanda",
  LV: "Lettonia",
  LT: "Lituania",
  LU: "Lussemburgo",
  MT: "Malta",
  NL: "Paesi Bassi",
  PL: "Polonia",
  PT: "Portogallo",
  CZ: "Repubblica Ceca",
  RO: "Romania",
  SK: "Slovacchia",
  SI: "Slovenia",
  ES: "Spagna",
  SE: "Svezia",
  HU: "Ungheria",
  GB: "Regno Unito",
  CH: "Svizzera",
};

interface Profile {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  vat_number: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  country: string | null;
}

interface ShippingCalc {
  zone: ShippingZone;
  totalWeight: number;
  shippingCost: number;
  codSurcharge: number;
  fragileShippingCost: number;
  includesIva?: boolean;
}

export default function CheckoutClient() {
  const {
    items,
    loaded: cartLoaded,
    removeItem,
    updateQuantity,
    totalPrice,
    totalItems,
  } = useCart();
  const { t, formatPrice } = useLocale();
  const { dealerDiscount, isDealer, pricesIncludeVat } = useUser();
  const searchParams = useSearchParams();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [paying, setPaying] = useState(false);
  const payingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isCompany, setIsCompany] = useState(false);
  const [shippingCalc, setShippingCalc] = useState<ShippingCalc | null>(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [europeShippingMethod, setEuropeShippingMethod] = useState<EuropeShippingMethod>("standard_10");

  // VIES lookup (optional): mostra ragione sociale UE; il totale IVA usa paese / P.IVA italiana
  const [viesStatus, setViesStatus] = useState<"idle" | "loading" | "valid" | "invalid">("idle");
  const [viesCompanyName, setViesCompanyName] = useState<string | null>(null);
  const [vatDraft, setVatDraft] = useState("");

  // Track country/province for shipping calculation
  const [selectedCountry, setSelectedCountry] = useState("Italia");
  const [selectedProvince, setSelectedProvince] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "bank_transfer">("stripe");
  const [graphicUploadChoice, setGraphicUploadChoice] = useState<"now" | "later">("now");
  const [graphicToken, setGraphicToken] = useState<string | null>(null);
  const [graphicDisclaimer, setGraphicDisclaimer] = useState(false);
  const [graphicBusy, setGraphicBusy] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<AppliedDiscount | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const belowMinItems = items.filter((item) =>
    isBelowMinQuantity(item.quantity, item.minQuantity)
  );
  const hasPrint = items.some((i) => parsePrintOption(i.printOption) !== "none");
  const printTotal = items.reduce(
    (sum, i) => sum + (Number(i.printSurcharge) || 0) * i.quantity,
    0
  );

  useEffect(() => {
    const code = searchParams.get("error");
    if (!code) return;
    const key = STRIPE_RETURN_ERROR_KEYS[code];
    setError(key ? t(key) : `Errore pagamento: ${code}`);
  }, [searchParams, t]);

  // I dati del profilo vengono precompilati ma restano liberamente modificabili
  // (es. spedizione presso sede secondaria, cliente finale o fiera/evento).
  const lockShipping = false;

  // Fetch user profile for pre-fill
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          setProfile(data.profile);
          // Set initial country/province from profile
          const country = data.profile.country
            ? COUNTRY_TO_NAME[data.profile.country] || data.profile.country
            : "Italia";
          setSelectedCountry(country);
          setSelectedProvince(data.profile.province || "");
          setAddressLine(data.profile.address_line1 || "");
          setCity(data.profile.city || "");
          setZip(data.profile.postal_code || "");
          // Pre-fill company toggle
          if (data.profile.company || data.profile.vat_number) {
            setIsCompany(true);
          }
        }
      })
      .catch(() => {})
      .finally(() => setProfileLoaded(true));
  }, []);

  // Calculate shipping when items/country/province/method change
  const calcShipping = useCallback(async () => {
    if (!items.length) return;
    setShippingLoading(true);
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
          country: selectedCountry,
          province: selectedProvince,
          ...(selectedCountry !== "Italia" && !lockShipping && { europeShippingMethod }),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setShippingCalc(data);
      }
    } catch {
      // Silently fail shipping calc
    } finally {
      setShippingLoading(false);
    }
  }, [items, selectedCountry, selectedProvince, europeShippingMethod, lockShipping]);

  useEffect(() => {
    if (profileLoaded) {
      setVatDraft(profile?.vat_number ?? "");
    }
  }, [profileLoaded, profile?.vat_number]);

  useEffect(() => {
    if (profileLoaded) {
      calcShipping();
    }
  }, [calcShipping, profileLoaded]);

  useEffect(() => {
    const code = zip.trim();
    if (selectedCountry !== "Italia" || !/^\d{5}$/.test(code)) return;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/address/search?q=${encodeURIComponent(code)}&country=Italia`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: AddressSuggestion[] };
        const hit = data.suggestions?.find((s) => s.city && (!s.zip || s.zip === code));
        if (!hit) return;
        if (hit.city) setCity(hit.city);
        if (hit.province && !lockShipping) setSelectedProvince(hit.province);
      } catch {
        // Keep manual city/province if lookup fails.
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [zip, selectedCountry, lockShipping]);

  const billingVatForDisplay = useMemo(() => {
    if (isCompany && vatDraft.trim()) return vatDraft.trim();
    const profileVat = profile?.vat_number?.trim();
    if (profileVat && (profile?.company?.trim() || isDealer)) return profileVat;
    return undefined;
  }, [isCompany, vatDraft, profile, isDealer]);

  const italianVatIncluded = useMemo(() => {
    if (!profileLoaded && !billingVatForDisplay) return pricesIncludeVat;
    return italianVatIncludedOnProducts(selectedCountry, billingVatForDisplay);
  }, [profileLoaded, billingVatForDisplay, pricesIncludeVat, selectedCountry]);

  // totalPrice is already discounted (discount applied in AddToCartButton).
  // Il sovrapprezzo stampa non è scontato: va escluso dal calcolo del risparmio dealer.
  const productTotal = Math.round((totalPrice - printTotal) * 100) / 100;
  const originalProductTotal = dealerDiscount
    ? Math.round((productTotal / (1 - dealerDiscount / 100)) * 100) / 100
    : productTotal;
  const originalTotal = Math.round((originalProductTotal + printTotal) * 100) / 100;
  const dealerSaving = originalProductTotal - productTotal;

  const productsNetIt = grossToNetItalianVat(totalPrice);
  const productsChargeSubtotal = italianVatIncluded ? totalPrice : productsNetIt;
  const couponAmount = appliedDiscount
    ? computeDiscountAmount(productsChargeSubtotal, appliedDiscount.type, appliedDiscount.value)
    : 0;
  // Spedizione gratuita sopra soglia: stessa regola di /api/checkout (lib/volume-pricing).
  const freeShipping = shippingCalc
    ? qualifiesForFreeShipping(
        Math.round((productsChargeSubtotal - couponAmount) * 100) / 100,
        shippingCalc.zone
      )
    : false;
  const missingForFreeShipping =
    shippingCalc && !freeShipping && FREE_SHIPPING_ZONES.includes(shippingCalc.zone)
      ? Math.round((FREE_SHIPPING_THRESHOLD - (productsChargeSubtotal - couponAmount)) * 100) / 100
      : 0;
  const shippingCost = freeShipping ? 0 : shippingCalc?.shippingCost ?? 0;
  const fragileShippingCost = shippingCalc?.fragileShippingCost ?? 0;
  // Il server somma tariffa base e sovrapprezzo fragile: qui va mostrato lo stesso totale.
  const effectiveShippingCost = Math.round((shippingCost + fragileShippingCost) * 100) / 100;
  const shippingIncludesIva =
    shippingCalc?.includesIva ?? selectedCountry === "Italia";
  const baseTotal = totalPrice + effectiveShippingCost;

  const beginCheckoutTracked = useRef(false);
  useEffect(() => {
    if (!cartLoaded || beginCheckoutTracked.current || items.length === 0) return;
    beginCheckoutTracked.current = true;
    trackEvent("begin_checkout", {
      value: totalPrice,
      currency: "EUR",
      items: items.map((i) => ({
        item_id: String(i.id),
        item_name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }, [cartLoaded, items, totalPrice]);
  const grandTotal = italianVatIncluded
    ? Math.round((baseTotal - couponAmount) * 100) / 100
    : Math.round((productsNetIt - couponAmount + effectiveShippingCost) * 100) / 100;
  const vatAmount = chargedItalianVat({
    productsGrossAfterDiscount: Math.round((productsChargeSubtotal - couponAmount) * 100) / 100,
    shippingGross: effectiveShippingCost,
    italianVatIncluded,
    shippingIncludesIva,
  });

  function discountMessage(error: string, minOrderAmount?: number | null) {
    const key = DISCOUNT_ERROR_KEYS[error] || "checkout.discount.error";
    const amount =
      minOrderAmount != null && Number.isFinite(minOrderAmount)
        ? formatPrice(minOrderAmount)
        : "";
    return t(key).replace("{amount}", amount);
  }

  async function applyDiscountCode() {
    const code = discountInput.trim();
    if (!code) {
      setDiscountError(t("checkout.discount.invalid"));
      return;
    }
    setDiscountLoading(true);
    setDiscountError(null);
    try {
      const res = await fetch("/api/checkout/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: productsChargeSubtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAppliedDiscount(null);
        setDiscountError(discountMessage(data.error, data.minOrderAmount));
        return;
      }
      setAppliedDiscount({
        code: data.code,
        type: data.type,
        value: Number(data.value),
        minOrderAmount: data.minOrderAmount != null ? Number(data.minOrderAmount) : null,
      });
      setDiscountInput(data.code);
      setDiscountError(null);
    } catch {
      setDiscountError(t("checkout.discount.error"));
    } finally {
      setDiscountLoading(false);
    }
  }

  useEffect(() => {
    if (!appliedDiscount) return;
    if (
      appliedDiscount.minOrderAmount != null &&
      productsChargeSubtotal + 1e-9 < appliedDiscount.minOrderAmount
    ) {
      setAppliedDiscount(null);
      setDiscountError(
        discountMessage("min_order", appliedDiscount.minOrderAmount)
      );
    }
    // formatPrice/t are stable enough for display; we only react to cart/code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedDiscount, productsChargeSubtotal]);

  // VIES validation handler
  async function checkVies(vatNumberValue: string) {
    if (!vatNumberValue || selectedCountry === "Italia") {
      setViesStatus("idle");
      setViesCompanyName(null);
      return;
    }

    // Map country name to ISO code for VIES
    const countryCodeMap: Record<string, string> = {
      Austria: "AT", Belgio: "BE", Bulgaria: "BG", Croazia: "HR",
      Danimarca: "DK", Estonia: "EE", Finlandia: "FI", Francia: "FR",
      Germania: "DE", Grecia: "EL", Irlanda: "IE", Lettonia: "LV",
      Lituania: "LT", Lussemburgo: "LU", Malta: "MT", "Paesi Bassi": "NL",
      Polonia: "PL", Portogallo: "PT", "Repubblica Ceca": "CZ", Romania: "RO",
      Slovacchia: "SK", Slovenia: "SI", Spagna: "ES", Svezia: "SE",
      Ungheria: "HU",
    };

    const cc = countryCodeMap[selectedCountry];
    if (!cc) {
      setViesStatus("idle");
      return;
    }

    // Strip country prefix if present
    const cleanVat = vatNumberValue.replace(/^[A-Z]{2}/i, "").trim();
    if (cleanVat.length < 4) return;

    setViesStatus("loading");
    try {
      const res = await fetch("/api/vies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: cc, vatNumber: cleanVat }),
      });
      const data = await res.json();
      if (data.valid) {
        setViesStatus("valid");
        setViesCompanyName(data.name);
      } else {
        setViesStatus("invalid");
        setViesCompanyName(null);
      }
    } catch {
      setViesStatus("idle");
    }
  }

  useEffect(() => {
    if (selectedCountry === "Italia" || !isCompany) {
      setViesStatus("idle");
      setViesCompanyName(null);
    }
  }, [selectedCountry, isCompany]);

  if (!cartLoaded) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin mb-3" />
        <p className="text-sm text-muted">
          {t("checkout.loading")}
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="w-20 h-20 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
          <ShoppingBag className="w-9 h-9 text-muted/40" />
        </div>
        {error && (
          <div className="mb-4 max-w-md px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 text-left">
            {error}
          </div>
        )}
        <p className="text-foreground font-semibold mb-1">
          {t("checkout.empty")}
        </p>
        <p className="text-sm text-muted mb-6">{t("cart.empty.cta")}</p>
        <Link
          href="/"
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-white text-sm font-semibold hover:shadow-lg hover:shadow-sky-500/25 transition-all"
        >
          {t("checkout.empty.cta")}
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (payingRef.current) return;
    if (!acceptedTerms) {
      setError(t("checkout.terms_required"));
      return;
    }
    if (graphicBusy) {
      setError(t("checkout.graphic_wait"));
      return;
    }
    if ((hasPrint || graphicToken) && !graphicDisclaimer) {
      setError(t("print.conditions_required"));
      return;
    }
    if (belowMinItems.length > 0) {
      const details = belowMinItems
        .map((item) => `${item.name} (min. ${item.minQuantity ?? 1})`)
        .join(", ");
      setError(t("checkout.min_qty_blocked").replace("{details}", details));
      return;
    }
    payingRef.current = true;
    setPaying(true);
    setError(null);

    const form = new FormData(e.currentTarget);

    const shippingInfo = {
      name: form.get("name") as string,
      email: form.get("email") as string,
      phone: form.get("phone") as string,
      address: form.get("address") as string,
      city: form.get("city") as string,
      zip: form.get("zip") as string,
      province: ((form.get("province") as string) || "").toUpperCase().slice(0, 2),
      country: form.get("country") as string,
      notes: form.get("notes") as string,
    };

    const billingInfo = isCompany
      ? {
          company: form.get("company") as string,
          vatNumber: form.get("vat_number") as string,
          sdiCode: form.get("sdi_code") as string,
          pec: form.get("pec") as string,
          fiscalCode: form.get("fiscal_code") as string,
        }
      : undefined;

    const companyTrim = billingInfo?.company?.trim();
    if (companyTrim && shippingInfo.country === "Italia") {
      const vat = (billingInfo?.vatNumber || "").trim();
      const foreignPrefix = vat ? euVatCountryPrefix(vat) : null;
      const isForeignEuVat = !!(foreignPrefix && foreignPrefix !== "IT");
      if (!isForeignEuVat && !isValidItalianPartitaIva(vat)) {
        setError(t("checkout.vat_italy_company_required"));
        payingRef.current = false;
        setPaying(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            image: i.image,
            lineKey: i.lineKey,
            lineNotes: i.lineNotes ?? null,
            printOption: i.printOption ?? "none",
          })),
          shippingInfo,
          billingInfo,
          paymentMethod,
          acceptedTerms: true,
          ...(hasPrint || graphicToken
            ? { printTermsAccepted: graphicDisclaimer }
            : {}),
          ...(graphicToken && graphicUploadChoice === "now"
            ? {
                customGraphicToken: graphicToken,
                customGraphicDisclaimerAccepted: graphicDisclaimer,
              }
            : {}),
          ...(shippingInfo.country !== "Italia" && !lockShipping && { europeShippingMethod }),
          ...(appliedDiscount ? { discountCode: appliedDiscount.code } : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Errore durante il pagamento");
        payingRef.current = false;
        setPaying(false);
        return;
      }

      if (data.url) {
        savePendingPurchase({
          value: grandTotal,
          currency: "EUR",
          payment_type: paymentMethod,
          ...(appliedDiscount ? { coupon: appliedDiscount.code } : {}),
          items: items.map((i) => ({
            item_id: String(i.id),
            item_name: i.name,
            price: i.price,
            quantity: i.quantity,
          })),
        });
        trackEvent("add_payment_info", { value: grandTotal, currency: "EUR", payment_type: paymentMethod });
        window.location.href = data.url;
        return;
      }

      setError("Errore inatteso");
      payingRef.current = false;
      setPaying(false);
    } catch {
      setError("Errore di connessione. Riprova.");
      payingRef.current = false;
      setPaying(false);
    }
  }

  // Default values from profile
  const defaults = {
    name: profile
      ? [profile.first_name, profile.last_name].filter(Boolean).join(" ")
      : "",
    email: profile?.email || "",
    phone: profile?.phone || "",
    address: profile?.address_line1 || "",
    city: profile?.city || "",
    zip: profile?.postal_code || "",
    province: profile?.province || "",
    country: profile?.country
      ? COUNTRY_TO_NAME[profile.country] || profile.country
      : "Italia",
    company: profile?.company || "",
    vatNumber: profile?.vat_number || "",
  };

  function applyAddressSuggestion(suggestion: AddressSuggestion) {
    if (suggestion.address) setAddressLine(suggestion.address);
    else if (!addressLine.trim()) setAddressLine("");
    if (suggestion.city) setCity(suggestion.city);
    if (suggestion.zip) setZip(suggestion.zip);
    if (!lockShipping) {
      if (suggestion.province) setSelectedProvince(suggestion.province);
      if (suggestion.country && COUNTRIES.includes(suggestion.country)) {
        setSelectedCountry(suggestion.country);
      }
    }
  }

  const inputClass =
    "w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition";
  const lockedInputClass =
    inputClass + " bg-stone-100 dark:bg-stone-800/60 text-muted cursor-not-allowed";

  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6 sm:py-10">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {t("checkout.back")}
      </Link>

      <CheckoutProgress current={1} />

      <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
        {t("checkout.title")}
      </h1>
      {!profile && profileLoaded && (
        <p className="text-sm text-muted mb-6">{t("checkout.guest_note")}</p>
      )}

      {/* Logged-in indicator */}
      {profile && (
        <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-400">
          <User className="w-4 h-4" />
          {t("checkout.prefilled")}
        </div>
      )}

      {error && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Form - takes 3 cols */}
        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-6">
          {/* Shipping info */}
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-5">
              <Truck className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-foreground">
                {t("checkout.shipping_info")}
              </h2>
            </div>

            {!profileLoaded ? (
              <div className="flex items-center justify-center py-8 text-muted">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                {t("checkout.loading")}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.name")} *
                  </label>
                  <input
                    required
                    type="text"
                    name="name"
                    autoComplete="name"
                    defaultValue={defaults.name}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.email")} *
                  </label>
                  <input
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                    defaultValue={defaults.email}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.phone")}
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    defaultValue={defaults.phone}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.address")} *
                  </label>
                  <AddressAutocomplete
                    required
                    name="address"
                    value={addressLine}
                    onChange={setAddressLine}
                    onSelect={applyAddressSuggestion}
                    country={selectedCountry}
                    placeholder={t("checkout.address_placeholder")}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.city")} *
                  </label>
                  <input
                    required
                    type="text"
                    name="city"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.zip")} *
                  </label>
                  <input
                    required
                    type="text"
                    name="zip"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.country")} *
                  </label>
                  {lockShipping ? (
                    <>
                      <input type="hidden" name="country" value={selectedCountry} />
                      <input
                        type="text"
                        readOnly
                        value={selectedCountry}
                        className={lockedInputClass}
                      />
                      <p className="mt-1.5 text-[11px] text-muted">
                        {t("checkout.shipping_locked_note")}
                      </p>
                    </>
                  ) : (
                    <select
                      required
                      name="country"
                      value={selectedCountry}
                      autoComplete="country-name"
                      onChange={(e) => {
                        setSelectedCountry(e.target.value);
                        if (e.target.value !== "Italia") {
                          setSelectedProvince("");
                        } else {
                          setEuropeShippingMethod("standard_10");
                        }
                      }}
                      className={inputClass}
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {selectedCountry === "Italia" && (
                  <div>
                    <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                      {t("checkout.province")}
                    </label>
                    <input
                      type="text"
                      name="province"
                      autoComplete="address-level1"
                      value={selectedProvince}
                      onChange={(e) => setSelectedProvince(e.target.value.toUpperCase().slice(0, 2))}
                      maxLength={2}
                      readOnly={lockShipping}
                      className={(lockShipping ? lockedInputClass : inputClass) + " uppercase"}
                      placeholder="TV"
                    />
                  </div>
                )}
                {/* Europe / foreign shipping method selector (nascosto quando la
                    spedizione è bloccata sull'indirizzo di riferimento) */}
                {selectedCountry !== "Italia" && !lockShipping && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-foreground/70 mb-2">
                      Metodo di spedizione *
                    </label>
                    <div className="space-y-2">
                      {[
                        {
                          value: "standard_10" as EuropeShippingMethod,
                          label: "Trasporto Estero 10 kg",
                          price: "€ 20,00",
                        },
                        {
                          value: "standard_30" as EuropeShippingMethod,
                          label: "Trasporto Estero 30 kg",
                          price: "€ 30,00",
                        },
                        {
                          value: "dhl" as EuropeShippingMethod,
                          label: "DHL Express",
                          price: "€ 45,00",
                        },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                            europeShippingMethod === opt.value
                              ? "border-accent bg-sky-50/50 dark:bg-sky-950/20"
                              : "border-border hover:border-accent/30"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="europeShippingMethodRadio"
                              value={opt.value}
                              checked={europeShippingMethod === opt.value}
                              onChange={() => setEuropeShippingMethod(opt.value)}
                              className="text-accent focus:ring-accent/30"
                            />
                            <span className="text-sm font-medium text-foreground">{opt.label}</span>
                          </div>
                          <span className="text-sm font-semibold text-accent">{opt.price}</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-muted mt-1.5">Prezzi IVA esclusa</p>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.notes")}
                  </label>
                  <textarea
                    name="notes"
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            )}
          </div>

          {hasPrint && (
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <ImageIcon className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-foreground">
                {t("checkout.graphic_title")}
              </h2>
            </div>
            <p className="text-sm text-muted mb-4">{t("checkout.graphic_later")}</p>

            {/* Scelta modalità invio grafica */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => setGraphicUploadChoice("now")}
                className={`p-3 rounded-xl border text-left transition-all ${
                  graphicUploadChoice === "now"
                    ? "border-accent bg-sky-50/70 dark:bg-sky-950/30"
                    : "border-border hover:border-accent/40"
                }`}
              >
                <span className="block text-sm font-semibold text-foreground">
                  Carica ora il file di stampa
                </span>
                <span className="block text-xs text-muted mt-0.5">
                  Allega subito PNG o PDF definitivo (max 10 MB)
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGraphicUploadChoice("later");
                  setGraphicToken(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  graphicUploadChoice === "later"
                    ? "border-accent bg-sky-50/70 dark:bg-sky-950/30"
                    : "border-border hover:border-accent/40"
                }`}
              >
                <span className="block text-sm font-semibold text-foreground">
                  Invia la grafica dopo l&apos;ordine
                </span>
                <span className="block text-xs text-muted mt-0.5">
                  Concludi ora e carica il file da «I miei ordini» o via email
                </span>
              </button>
            </div>

            <PrintConditionsAcceptance
              checked={graphicDisclaimer}
              onChange={setGraphicDisclaimer}
              id="checkout-print-terms"
            />
            {graphicUploadChoice === "now" ? (
              <div className="mt-4">
                <CustomGraphicUploader
                  mode="pending"
                  disclaimerAccepted={graphicDisclaimer}
                  onTokenChange={setGraphicToken}
                  onBusyChange={setGraphicBusy}
                />
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/60 dark:bg-sky-950/25 px-4 py-3 text-xs text-foreground">
                Potrai caricare il file PNG/PDF definitivo in qualsiasi momento dalla sezione{" "}
                <strong>I miei ordini</strong> oppure inviarlo a{" "}
                <span className="font-semibold text-accent">info@bitora.it</span> citando il numero
                d&apos;ordine. La produzione parte dopo che avrai approvato la preview di stampa.
              </div>
            )}
          </div>
          )}

          {/* Billing / Company info (optional) */}
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold text-foreground">
                  {t("checkout.billing_title")}
                </h2>
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer mb-4">
              <input
                type="checkbox"
                checked={isCompany}
                onChange={(e) => setIsCompany(e.target.checked)}
                className="w-4 h-4 rounded border-border text-accent focus:ring-accent/30"
              />
              <span className="text-sm text-foreground">
                {t("checkout.billing_invoice_toggle")}
              </span>
            </label>

            {isCompany && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5 mt-4">
                    {t("checkout.billing_company_name")} *
                  </label>
                  <input
                    required={isCompany}
                    type="text"
                    name="company"
                    defaultValue={defaults.company}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.billing_vat")} *
                  </label>
                  <div className="flex gap-2">
                    <input
                      required={isCompany}
                      type="text"
                      name="vat_number"
                      value={vatDraft}
                      onChange={(e) => setVatDraft(e.target.value)}
                      placeholder="IT01234567890"
                      className={`${inputClass} flex-1`}
                    />
                    {isCompany && selectedCountry !== "Italia" && (
                      <button
                        type="button"
                        onClick={() => {
                          checkVies(vatDraft);
                        }}
                        disabled={viesStatus === "loading"}
                        className="px-3 py-2 rounded-xl border border-border bg-surface text-xs font-semibold hover:bg-accent/5 hover:border-accent/30 transition-all shrink-0 disabled:opacity-50"
                      >
                        {viesStatus === "loading" ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          t("checkout.billing_vies_check")
                        )}
                      </button>
                    )}
                  </div>
                  {/* VIES result */}
                  {viesStatus === "valid" && (
                    <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-xs text-green-700 dark:text-green-400">
                      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      <div>
                        <span className="font-semibold">
                          {t("checkout.billing_vies_valid")}
                        </span>
                        {viesCompanyName && <span className="ml-1">({viesCompanyName})</span>}
                      </div>
                    </div>
                  )}
                  {viesStatus === "invalid" && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                      {t("checkout.billing_vies_invalid")}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.billing_fiscal_code")}
                  </label>
                  <input
                    type="text"
                    name="fiscal_code"
                    placeholder={t("checkout.optional")}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.billing_sdi")}
                  </label>
                  <input
                    type="text"
                    name="sdi_code"
                    placeholder={t("checkout.billing_sdi_placeholder")}
                    maxLength={7}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/70 mb-1.5">
                    {t("checkout.billing_pec")}
                  </label>
                  <input
                    type="email"
                    name="pec"
                    placeholder="pec@azienda.it"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Payment */}
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-foreground">
                {t("checkout.payment")}
              </h2>
            </div>

            <div className="space-y-3">
              {/* Option 1: Stripe (Card, Apple Pay, Google Pay) */}
              <label
                className={`flex items-start justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === "stripe"
                    ? "border-accent bg-sky-50/50 dark:bg-sky-950/20 ring-1 ring-accent/20"
                    : "border-border hover:border-accent/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethodRadio"
                    checked={paymentMethod === "stripe"}
                    onChange={() => setPaymentMethod("stripe")}
                    className="mt-1 text-accent focus:ring-accent/30"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground text-sm">
                        Carta di Credito / Debito, Apple Pay, Google Pay
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                        Immediato
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {t("checkout.payment.stripe_description")}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      {["VISA", "Mastercard", "Amex", "Apple Pay", "Google Pay"].map((badge) => (
                        <span
                          key={badge}
                          className="px-2 py-0.5 rounded border border-border bg-background text-[10px] font-semibold text-foreground/80"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <Lock className="w-4 h-4 text-accent mt-0.5 shrink-0" />
              </label>

              {/* Option 2: Bank Transfer */}
              <label
                className={`flex items-start justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === "bank_transfer"
                    ? "border-accent bg-sky-50/50 dark:bg-sky-950/20 ring-1 ring-accent/20"
                    : "border-border hover:border-accent/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethodRadio"
                    checked={paymentMethod === "bank_transfer"}
                    onChange={() => setPaymentMethod("bank_transfer")}
                    className="mt-1 text-accent focus:ring-accent/30"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground text-sm">
                        Bonifico Bancario Anticipato
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-200 dark:bg-stone-800 text-foreground/80">
                        B2B / Aziende
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      Ricevi subito via email le coordinate IBAN e il link per allegare la contabile e velocizzare l&apos;evasione.
                    </p>
                    {paymentMethod === "bank_transfer" && (
                      <div className="mt-2.5 p-3 rounded-lg bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 space-y-0.5">
                        <p>
                          <strong>Intestatario:</strong> {SITE.bankHolder}
                        </p>
                        <p>
                          <strong>IBAN:</strong>{" "}
                          <span className="font-mono font-semibold">{SITE.iban}</span>
                        </p>
                        <p className="text-[11px] opacity-85 pt-0.5">
                          Dopo la conferma potrai caricare la contabile direttamente online.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <Building2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              required
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-sky-600"
            />
            <span>
              {t("checkout.terms_accept")}{" "}
              <Link
                href="/come-acquistare"
                className="text-accent font-medium hover:underline"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                {t("footer.info_terms")}
              </Link>{" "}
              {t("checkout.terms_and")}{" "}
              <Link
                href="/resi"
                className="text-accent font-medium hover:underline"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                {t("footer.info_returns")}
              </Link>
              .
            </span>
          </label>

          {belowMinItems.length > 0 && (
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {t("checkout.min_qty_blocked").replace(
                "{details}",
                belowMinItems
                  .map((item) => `${item.name} (min. ${item.minQuantity ?? 1})`)
                  .join(", ")
              )}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              paying ||
              !profileLoaded ||
              !acceptedTerms ||
              graphicBusy ||
              (hasPrint && !graphicDisclaimer) ||
              belowMinItems.length > 0
            }
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-white font-bold text-base hover:shadow-lg hover:shadow-sky-500/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {paying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {paymentMethod === "bank_transfer"
                  ? t("checkout.submitting")
                  : t("checkout.submitting_stripe")}
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                {paymentMethod === "bank_transfer"
                  ? t("checkout.confirm_order_total").replace("{total}", formatPrice(grandTotal))
                  : t("checkout.pay_with_stripe").replace("{total}", formatPrice(grandTotal))}
              </>
            )}
          </button>

          <p className="text-[11px] text-muted text-center">
            {t("checkout.terms")}
          </p>
        </form>

        {/* Order summary - takes 2 cols */}
        <div className="lg:col-span-2">
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 sticky top-24">
            <div className="flex items-center gap-2 mb-5">
              <ShoppingBag className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-foreground">
                {t("checkout.summary")} ({totalItems})
              </h2>
            </div>

            <div className="space-y-3 mb-5 max-h-[45vh] overflow-y-auto">
              {items.map((item) => (
                <div
                  key={cartLineId(item)}
                  className="flex gap-3 p-3 rounded-xl bg-stone-50/60 dark:bg-stone-800/40 border border-border/50"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative w-16 h-16 rounded-lg bg-surface border border-border overflow-hidden shrink-0"
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-sm font-bold text-muted/30">
                          {item.name.charAt(0)}
                        </span>
                      </div>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground line-clamp-1">
                      {item.name}
                    </p>
                    {item.lineNotes && (
                      <p className="text-xs text-muted mt-0.5 line-clamp-2">{item.lineNotes}</p>
                    )}
                    <p className="text-sm font-bold text-accent mt-0.5">
                      {formatPrice(
                        italianVatIncluded ? item.price : grossToNetItalianVat(item.price)
                      )}{" "}
                      <span className="text-[11px] font-semibold text-muted">{t("product.price_each")}</span>
                    </p>
                    <div className="flex items-start justify-between mt-1.5">
                      <FreeQuantityInput
                        value={item.quantity}
                        min={item.minQuantity ?? 1}
                        variant="checkout"
                        minError={t("checkout.min_qty").replace(
                          "{qty}",
                          String(item.minQuantity ?? 1)
                        )}
                        decreaseLabel="Diminuisci quantità"
                        increaseLabel="Aumenta quantità"
                        onChange={(next) => updateQuantity(item.id, next, item.lineKey)}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(item.id, item.lineKey)}
                        className="p-1 rounded text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted">{t("cart.subtotal")}</span>
                <span className="font-medium text-foreground">
                  {formatPrice(
                    italianVatIncluded
                      ? isDealer && dealerDiscount
                        ? originalTotal
                        : totalPrice
                      : isDealer && dealerDiscount
                        ? grossToNetItalianVat(originalTotal)
                        : productsNetIt
                  )}
                </span>
              </div>
              {printTotal > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted">{t("print.surcharge_label")}</span>
                  <span className="font-medium text-foreground">
                    {formatPrice(
                      italianVatIncluded ? printTotal : grossToNetItalianVat(printTotal)
                    )}
                  </span>
                </div>
              )}
              {isDealer && dealerDiscount && dealerSaving > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-green-600">
                    {t("checkout.dealer_discount").replace("{percent}", String(dealerDiscount))}
                  </span>
                  <span className="font-medium text-green-600">
                    -{formatPrice(italianVatIncluded ? dealerSaving : grossToNetItalianVat(dealerSaving))}
                  </span>
                </div>
              )}
              <div className="pt-2">
                {appliedDiscount ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/30 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs text-green-700 dark:text-green-400 font-medium">
                        {t("checkout.discount.applied").replace("{code}", appliedDiscount.code)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedDiscount(null);
                        setDiscountError(null);
                      }}
                      className="text-xs font-medium text-green-700 dark:text-green-400 hover:underline shrink-0"
                    >
                      {t("checkout.discount.remove")}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <TicketPercent className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                      <input
                        type="text"
                        value={discountInput}
                        onChange={(e) => {
                          setDiscountInput(e.target.value.toUpperCase());
                          if (discountError) setDiscountError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void applyDiscountCode();
                          }
                        }}
                        placeholder={t("checkout.discount.placeholder")}
                        autoComplete="off"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void applyDiscountCode()}
                      disabled={discountLoading || !discountInput.trim()}
                      className="px-3 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-surface-hover disabled:opacity-50"
                    >
                      {discountLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        t("checkout.discount.apply")
                      )}
                    </button>
                  </div>
                )}
                {discountError && (
                  <p className="text-xs text-red-600 mt-1.5">{discountError}</p>
                )}
              </div>
              {couponAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-green-600">
                    {t("checkout.discount.applied").replace("{code}", appliedDiscount?.code ?? "")}
                  </span>
                  <span className="font-medium text-green-600">
                    -{formatPrice(couponAmount)}
                  </span>
                </div>
              )}
              {fragileShippingCost > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Supplemento collo fragile (DHL)</span>
                  {shippingLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-muted" />
                  ) : (
                    <span className="font-medium text-foreground">
                      {formatPrice(fragileShippingCost)}
                    </span>
                  )}
                </div>
              )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted">{t("checkout.shipping")}</span>
                  {shippingLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-muted" />
                  ) : shippingCalc ? (
                    freeShipping ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">Gratis</span>
                    ) : (
                      <span className="font-medium text-foreground">
                        {formatPrice(shippingCost)}
                      </span>
                    )
                  ) : (
                    <span className="text-muted text-xs">
                      {t("checkout.calculated")}
                    </span>
                  )}
                </div>
              {/* Solo quando la soglia è a portata: a 80 € di distanza sarebbe rumore. */}
              {missingForFreeShipping > 0 && missingForFreeShipping <= 40 && (
                <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-foreground dark:bg-sky-950/30">
                  Ti mancano <strong>{formatPrice(missingForFreeShipping)}</strong> per la{" "}
                  <strong>spedizione gratuita</strong>: aumenta i pezzi qui sopra.
                </p>
              )}
              <p className="text-xs text-muted pt-1">{t("checkout.delivery_note")}</p>
              {italianVatIncluded ? (
                <div className="flex justify-between text-sm">
                  <span className="text-muted">{t("checkout.vat_of_which")}</span>
                  <span className="font-medium text-foreground">
                    {formatPrice(vatAmount)}
                  </span>
                </div>
              ) : null}
              <div className="border-t border-border pt-3 flex justify-between">
                <span className="font-bold text-foreground">
                  {t("checkout.total")}
                </span>
                <span className="text-xl font-bold text-accent">
                  {formatPrice(grandTotal)}
                </span>
              </div>
              {italianVatIncluded ? (
                <p className="text-[11px] text-muted">
                  {t("checkout.vat_included_note")}
                </p>
              ) : (
                <p className="text-[11px] text-muted">
                  {t("checkout.vat_net_products_note")}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
