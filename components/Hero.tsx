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

function PhoneScreen({ use, locale }: { use: TapUse; locale: Locale }) {
  const { kind, heading, detail, action } = use.screen;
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
      <p className="mt-5 font-display text-xl font-extrabold lg:text-2xl leading-tight">{heading[locale]}</p>
      <p className="mt-1.5 text-sm text-ink/75">{detail[locale]}</p>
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

  return (
    <section className="bg-signal text-ink">
      <div className="mx-auto grid max-w-[1200px] gap-x-10 px-5 pt-9 md:px-8 md:pt-12 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="self-center lg:pb-10">
          <h1 className="max-w-[15ch] text-[clamp(2.35rem,5.2vw,4.1rem)] font-extrabold leading-[0.98] tracking-[-0.025em]">
            {t("hero2.title")}
          </h1>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed md:text-lg">{t("hero2.subtitle")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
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
          <div key={current.use.id} aria-hidden className="relative mx-auto mt-8 h-[300px] w-full max-w-[500px] overflow-hidden sm:h-[380px] lg:mt-0 lg:h-[440px]">
            {/* Il tag: disco bianco con le spire dell'antenna */}
            <div className="absolute left-0 top-1/2 aspect-square w-[62%] -translate-y-1/2">
              <span className="tap-ring absolute inset-0 rounded-full border-2 border-ink/70" />
              <span className="tap-ring absolute inset-[4%] rounded-full border-2 border-ink/50 [animation-delay:70ms]" />
              <span className="tap-ring absolute inset-[8%] rounded-full border-2 border-ink/30 [animation-delay:140ms]" />
              <span className="absolute inset-[12%] overflow-hidden rounded-full bg-white">
                {current.product.image && (
                  <Image src={current.product.image} alt="" fill priority sizes="300px" className="object-cover" />
                )}
              </span>
            </div>
            <div className="tap-phone absolute bottom-0 right-[3%] top-[7%] w-[176px] rounded-t-[32px] bg-ink px-[7px] pt-[7px] sm:w-[200px] lg:w-[220px]">
              <div className="relative h-full overflow-hidden rounded-t-[26px] bg-white">
                <span className="absolute left-1/2 top-3 h-4 w-14 -translate-x-1/2 rounded-full bg-ink" />
                <PhoneScreen use={current.use} locale={locale} />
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
