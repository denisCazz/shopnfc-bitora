"use client";

import Link from "next/link";
import { useLocale } from "@/lib/locale-context";

const STEPS = ["steps.choose", "steps.customize", "steps.order", "steps.ship"];

export default function PurchaseSteps() {
  const { t } = useLocale();

  return (
    <section className="bg-surface-alt">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
        <h2 className="max-w-[24ch] text-3xl font-bold tracking-tight md:text-4xl">{t("steps.title")}</h2>
        <ol className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((key, i) => (
            <li key={key} className="flex gap-4 lg:block">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-signal font-display text-lg font-extrabold text-ink">
                {i + 1}
              </span>
              <div className="lg:mt-4">
                <h3 className="text-lg font-bold">{t(`${key}_title`)}</h3>
                <p className="mt-1 leading-relaxed text-muted">{t(`${key}_text`)}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/assistente" className="mt-8 inline-block font-semibold text-accent underline underline-offset-4">
          Configura il carrello con l&apos;AI
        </Link>
      </div>
    </section>
  );
}
