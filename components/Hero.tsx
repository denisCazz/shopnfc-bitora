"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Star, User, Wrench } from "lucide-react";
import type { Product } from "@/data/products";
import { TAP_LABELS, TAP_USES, type TapUse } from "@/components/home/tap-uses";
import { useCatalogDisplayPrice } from "@/lib/use-catalog-display-price";
import { useLocale } from "@/lib/locale-context";
import { useUser } from "@/lib/user-context";
import { minQuantityForProduct } from "@/lib/min-quantity";
import type { Locale } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { productNeedsPrintOption } from "@/lib/print-options";
import { PREVIEW_NAME_MAX, setPreviewName, usePreviewName } from "@/lib/preview-name";
import PrintedCard from "@/components/product/PrintedCard";

const NAME_TEXT: Record<Locale, { label: string; placeholder: string; sample: string }> = {
  it: { label: "Scrivi il nome della tua attività e guardalo stampato", placeholder: "Es. Bar Centrale", sample: "Il tuo nome" },
  en: { label: "Type your business name and see it printed", placeholder: "E.g. Central Bar", sample: "Your name" },
  fr: { label: "Écrivez le nom de votre activité et voyez-le imprimé", placeholder: "Ex. Bar Central", sample: "Votre nom" },
  es: { label: "Escribe el nombre de tu negocio y míralo impreso", placeholder: "Ej. Bar Central", sample: "Tu nombre" },
};

function PhoneScreen({ use, locale, name }: { use: TapUse; locale: Locale; name: string }) {
  const { kind, action } = use.screen;
  // Il nome scritto dal cliente prende il posto del testo d'esempio dove ha senso
  const heading = kind === "brand" && name ? name : use.screen.heading[locale];
  const detail = (kind === "stars" || kind === "contact") && name ? name : use.screen.detail[locale];
  return (
    <div className="tap-screen flex h-full flex-col items-center justify-center px-4 pb-4 pt-9 text-center text-ink">
      {kind === "stars" ? (
        <span className="flex gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="h-6 w-6 fill-signal text-ink" strokeWidth={1.5} />
          ))}
        </span>
      ) : (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-signal">
          {kind === "contact" && <User className="h-7 w-7" />}
          {kind === "done" && <Check className="h-8 w-8" strokeWidth={3} />}
          {kind === "asset" && <Wrench className="h-7 w-7" />}
          {kind === "brand" && <span className="font-display text-sm font-extrabold">Logo</span>}
        </span>
      )}
      <p className="mt-5 font-display text-xl font-extrabold lg:text-2xl leading-tight [overflow-wrap:anywhere]">{heading}</p>
      <p className="mt-1.5 text-sm text-ink/75 [overflow-wrap:anywhere]">{detail}</p>
      <span className="mt-7 w-full rounded-full bg-sky-500 px-2 py-3 text-xs lg:text-sm font-bold text-white">{action[locale]}</span>
    </div>
  );
}

export default function Hero({ products }: { products: Product[] }) {
  const { t, locale } = useLocale();
  const { formatCatalogPrice } = useCatalogDisplayPrice();
  const { dealerDiscount } = useUser();
  const [active, setActive] = useState(0);

  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const uses = TAP_USES.flatMap((use) => {
    const product = bySlug.get(use.slug);
    return product ? [{ use, product }] : [];
  });
  const current = uses[active] ?? uses[0];
  const labels = TAP_LABELS[locale];
  const typedName = usePreviewName();
  const name = typedName.trim();
  const nameText = NAME_TEXT[locale];
  const isPrintable = (i: number) => productNeedsPrintOption({ categorySlug: uses[i]?.product.categorySlug ?? "" });
  const showsCard = isPrintable(uses[active] ? active : 0);

  function handleName(value: string) {
    setPreviewName(value);
    if (showsCard) return;
    const cardUse = uses.findIndex((_, i) => isPrintable(i));
    if (cardUse >= 0) setActive(cardUse);
  }

  return (
    <section className="bg-signal text-ink">
      <div className="mx-auto grid max-w-[1200px] gap-x-10 px-5 pt-9 md:px-8 md:pt-12 lg:grid-cols-2">
        <div className="self-center lg:pb-10">
          <h1 className="max-w-[15ch] text-[clamp(2.35rem,4.8vw,3.75rem)] font-extrabold leading-[0.98] tracking-[-0.025em]">
            {t("hero2.title")}
          </h1>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed md:text-lg">{t("hero2.subtitle")}</p>
          <div className="mt-6 max-w-[30rem]">
            <label htmlFor="hero-name" className="block text-sm font-bold">
              {nameText.label}
            </label>
            <input
              id="hero-name"
              type="text"
              value={typedName}
              maxLength={PREVIEW_NAME_MAX}
              placeholder={nameText.placeholder}
              autoComplete="organization"
              data-umami-event="hero_name_focus"
              onChange={(e) => handleName(e.target.value)}
              className="mt-2 w-full rounded-xl border-2 border-ink bg-white px-4 py-3 text-base font-semibold text-ink placeholder:font-normal placeholder:text-slate-500"
            />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#prodotti"
              data-umami-event="hero_shop"
              className="inline-flex items-center justify-center rounded-full bg-sky-500 px-7 py-3.5 font-bold text-white transition-colors hover:bg-sky-600"
            >
              {t("hero2.cta_shop")}
            </a>
            <Link
              href="/assistente"
              data-umami-event="hero_assistant"
              className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              {t("hero.cta_preview")}
            </Link>
          </div>
          <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>{t("hero2.proof").replace(/\s*·\s*$/, "")}</span>
            <a href={`tel:${SITE.phoneTel}`} className="whitespace-nowrap font-semibold hover:underline">
              {SITE.phone}
            </a>
          </p>
        </div>

        {current && (
          <div key={current.use.id} aria-hidden className="relative mx-auto mt-8 h-[290px] w-full max-w-[560px] overflow-hidden sm:h-[380px] lg:mt-0 lg:h-[540px] lg:self-end">
            {/* Il tag: disco bianco con le spire dell'antenna, oppure la tessera stampata */}
            <div className={`absolute top-1/2 aspect-square -translate-y-1/2 ${showsCard ? "left-[5%] w-[58%]" : "left-0 w-[58%]"}`}>
              <span className="tap-ring absolute inset-0 rounded-full border-2 border-ink/70" />
              <span className="tap-ring absolute inset-[4%] rounded-full border-2 border-ink/50 [animation-delay:70ms]" />
              <span className="tap-ring absolute inset-[8%] rounded-full border-2 border-ink/30 [animation-delay:140ms]" />
              {showsCard ? (
                <span className="absolute left-[-5%] top-1/2 block w-[116%] -translate-y-1/2 -rotate-6">
                  <PrintedCard name={name || nameText.sample} slug={current.product.slug} />
                </span>
              ) : (
                <span className="absolute inset-[12%] overflow-hidden rounded-full bg-white">
                  {current.product.image && (
                    <Image src={current.product.image} alt="" fill priority sizes="300px" className="object-cover" />
                  )}
                </span>
              )}
            </div>
            <div className="tap-phone absolute bottom-0 right-0 top-[7%] w-[150px] rounded-t-[32px] bg-ink px-[7px] pt-[7px] sm:w-[200px]">
              <div className="relative h-full overflow-hidden rounded-t-[26px] bg-white">
                <span className="absolute left-1/2 top-3 h-4 w-14 -translate-x-1/2 rounded-full bg-ink" />
                <PhoneScreen use={current.use} locale={locale} name={name} />
              </div>
            </div>
          </div>
        )}
      </div>

      {current && (
        <div className="bg-ink text-white">
          <div className="mx-auto max-w-[1200px] px-5 py-5 md:px-8 md:py-6">
            <h2 id="tap-question" className="text-lg font-bold">{labels.question}</h2>
            <div role="group" aria-labelledby="tap-question" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-1 scrollbar-none md:mx-0 md:flex-wrap md:px-0">
              {uses.map(({ use }, i) => (
                <button
                  key={use.id}
                  type="button"
                  aria-pressed={use.id === current.use.id}
                  onClick={() => setActive(i)}
                  data-umami-event="shop_by_use"
                  data-umami-event-use={use.id}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                    use.id === current.use.id ? "bg-signal text-ink" : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {use.title[locale]}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between" aria-live="polite">
              <div className="min-h-[4.5rem] md:min-h-0">
                <p className="max-w-[62ch] leading-relaxed">{current.use.text[locale]}</p>
                <p className="mt-1 text-sm text-slate-300">{labels.example}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-3">
                <p className="tabular-nums">
                  {minQuantityForProduct(current.product.minQuantity, current.product) > 1 && <span className="text-sm">{labels.from} </span>}
                  <strong className="font-display text-2xl">
                    {formatCatalogPrice(dealerDiscount ? current.product.price * (1 - dealerDiscount / 100) : current.product.price)}
                  </strong>
                  {minQuantityForProduct(current.product.minQuantity, current.product) > 1 && <span className="text-sm"> {labels.piece}</span>}
                </p>
                <Link
                  href={`/products/${current.product.slug}`}
                  data-umami-event="shop_by_use_product"
                  data-umami-event-use={current.use.id}
                  className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-signal"
                >
                  {labels.see}
                </Link>
                <Link href={current.use.guide} className="text-sm font-semibold underline underline-offset-4">
                  {labels.how}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
