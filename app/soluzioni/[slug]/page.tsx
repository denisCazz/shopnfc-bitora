import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import LandingHeader from "@/components/LandingHeader";
import PriceDisplay from "@/components/PriceDisplay";
import ProductRow from "@/components/ProductRow";
import { getUser } from "@/lib/auth";
import { getCardProductsBySlug } from "@/lib/card-product";
import { guideLinksForUseCase } from "@/lib/guides";
import { breadcrumbJsonLd, buildPageMetadata, collectionPageJsonLd, faqPageJsonLd } from "@/lib/seo";
import { getUseCase, USE_CASES } from "@/lib/use-cases";
import { whatsappUrl } from "@/lib/whatsapp";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return USE_CASES.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: Params) {
  const useCase = getUseCase((await params).slug);
  if (!useCase) return { title: "Pagina non trovata" };
  return buildPageMetadata({
    title: useCase.metaTitle,
    description: useCase.metaDescription,
    path: `/soluzioni/${useCase.slug}`,
    image: useCase.photo.src,
  });
}

export default async function UseCasePage({ params }: Params) {
  const useCase = getUseCase((await params).slug);
  if (!useCase) notFound();

  const [user, products] = await Promise.all([getUser(), getCardProductsBySlug(useCase.productSlugs)]);
  const main = products[0];
  const path = `/soluzioni/${useCase.slug}`;
  const guides = guideLinksForUseCase(useCase.slug);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: useCase.label, path },
          ]),
          collectionPageJsonLd({ name: useCase.h1, description: useCase.metaDescription, path, products }),
          faqPageJsonLd(useCase.faq),
        ]}
      />
      <LandingHeader user={user} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 md:px-8">
        <nav className="mb-6 text-xs text-muted lowercase">
          <Link href="/" className="hover:text-accent">home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-foreground">{useCase.label}</span>
        </nav>

        <div className="mb-12 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <h1 className="text-4xl font-extrabold leading-none tracking-tight text-foreground md:text-5xl">{useCase.h1}</h1>
            <p className="mt-4 max-w-2xl leading-relaxed text-muted">{useCase.intro}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href="#prodotti"
                data-umami-event="use_case_shop"
                data-umami-event-use={useCase.slug}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-bold text-accent-foreground hover:bg-accent-hover"
              >
                Vedi prodotti e prezzi
              </a>
              <a
                href={whatsappUrl(`Ciao, ho una domanda su: ${useCase.label}`)}
                target="_blank"
                rel="noopener noreferrer"
                data-umami-event="use_case_whatsapp"
                data-umami-event-use={useCase.slug}
                className="inline-flex items-center justify-center rounded-full border border-border px-6 py-3 font-semibold text-foreground hover:border-accent/40"
              >
                Chiedi su WhatsApp
              </a>
            </div>
          </div>

          <div>
            <div className="relative mb-5 aspect-[4/3] overflow-hidden rounded-3xl bg-photo">
              <Image src={useCase.photo.src} alt={useCase.photo.alt} fill priority sizes="(max-width: 1024px) 100vw, 540px" className="object-cover" />
            </div>
          {main && (
            <Link
              href={`/products/${main.slug}`}
              data-umami-event="use_case_main_product"
              data-umami-event-use={useCase.slug}
              className="group flex items-center gap-4"
            >
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-photo">
                {main.image && (
                  <Image src={main.image} alt={main.name} fill sizes="112px" className="object-cover mix-blend-multiply" />
                )}
              </div>
              <div className="min-w-0">
                <p className="inline-block rounded-full bg-signal px-2.5 py-1 text-xs font-bold text-ink">Il più adatto</p>
                <p className="mt-1 font-bold text-foreground group-hover:text-accent">{main.name}</p>
                <p className="mt-1 text-sm text-muted">{useCase.whyFirst}</p>
                <PriceDisplay price={main.price} className="mt-1 block font-display text-xl font-bold text-foreground tabular-nums" />
              </div>
            </Link>
          )}
          </div>
        </div>

        <ProductRow
          title="Prodotti consigliati"
          subtitle="Prezzi IVA inclusa, programmazione dei chip compresa."
          products={products}
        />

        <section className="mb-14">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Come si fa</h2>
          <ol className="mt-5 grid gap-6 md:grid-cols-3">
            {useCase.steps.map((step, i) => (
              <li key={step.title} className="border-t-4 border-signal pt-4">
                <h3 className="font-semibold text-foreground">{i + 1}. {step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mb-14 grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="text-xl font-bold text-foreground">Prima di ordinare</h2>
            <ul className="mt-4 space-y-3">
              {useCase.tips.map((tip) => (
                <li key={tip} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {tip}
                </li>
              ))}
            </ul>
            {guides.length > 0 && (
              <>
                <h3 className="mt-7 font-bold text-foreground">Guide utili</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {guides.map((g) => (
                    <li key={g.href}>
                      <Link href={g.href} className="text-accent underline-offset-4 hover:underline">{g.label}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <section>
            <h2 className="text-xl font-bold text-foreground">Domande frequenti</h2>
            <dl className="mt-4 space-y-4 text-sm">
              {useCase.faq.map((item) => (
                <div key={item.question}>
                  <dt className="font-semibold text-foreground">{item.question}</dt>
                  <dd className="mt-1 leading-relaxed text-muted">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section>
          <h2 className="text-lg font-bold text-foreground">Altri usi dell&apos;NFC</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {USE_CASES.filter((u) => u.slug !== useCase.slug).map((u) => (
              <li key={u.slug}>
                <Link href={`/soluzioni/${u.slug}`} className="inline-block rounded-full border border-border px-4 py-2 text-sm text-foreground hover:border-accent/40 hover:text-accent">
                  {u.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
