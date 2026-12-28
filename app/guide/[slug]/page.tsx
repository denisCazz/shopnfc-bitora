import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import LandingHeader from "@/components/LandingHeader";
import ProductRow from "@/components/ProductRow";
import GuideBlocks from "@/components/guides/GuideBlocks";
import { getUser } from "@/lib/auth";
import { getCardProductsBySlug } from "@/lib/card-product";
import { getGuide, GUIDES } from "@/lib/guides";
import { articleJsonLd, breadcrumbJsonLd, buildPageMetadata, faqPageJsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { whatsappUrl } from "@/lib/whatsapp";

type Params = { params: Promise<{ slug: string }> };

const DATE = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" });

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Params) {
  const guide = getGuide((await params).slug);
  if (!guide) return { title: "Pagina non trovata" };
  return buildPageMetadata({
    title: guide.metaTitle,
    description: guide.metaDescription,
    path: `/guide/${guide.slug}`,
    image: guide.image,
    article: { publishedTime: guide.publishedAt, modifiedTime: guide.updatedAt },
  });
}

export default async function GuidePage({ params }: Params) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();

  const [user, products] = await Promise.all([getUser(), getCardProductsBySlug(guide.productSlugs)]);
  const path = `/guide/${guide.slug}`;

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guide", path: "/guide" },
            { name: guide.label, path },
          ]),
          articleJsonLd({
            headline: guide.h1,
            description: guide.metaDescription,
            path,
            image: guide.image,
            publishedAt: guide.publishedAt,
            updatedAt: guide.updatedAt,
            sources: guide.sources,
          }),
          faqPageJsonLd(guide.faq),
        ]}
      />
      <LandingHeader user={user} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pt-8 pb-16 md:px-8">
        <nav aria-label="Percorso" className="mb-6 text-xs text-muted lowercase">
          <Link href="/" className="hover:text-accent">home</Link>
          <span className="mx-1.5">/</span>
          <Link href="/guide" className="hover:text-accent">guide</Link>
          <span className="mx-1.5">/</span>
          <span className="text-foreground">{guide.label}</span>
        </nav>

        <h1 className="max-w-[22ch] text-4xl font-extrabold leading-none tracking-tight text-foreground md:text-6xl">{guide.h1}</h1>
        <p className="mt-7 rounded-3xl bg-signal px-6 py-6 text-lg leading-relaxed text-ink md:mt-9 md:px-10 md:py-9 md:text-2xl md:leading-relaxed">
          {guide.answer}
        </p>
        <p className="mt-4 text-sm text-muted">
          A cura di {SITE.name}, aggiornata il <time dateTime={guide.updatedAt}>{DATE.format(new Date(guide.updatedAt))}</time>
        </p>

        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
          <article className="min-w-0 max-w-[68ch] text-[17px] leading-relaxed text-foreground">
            {guide.sections.map((section) => (
              <section key={section.id} id={section.id} className="mb-12 scroll-mt-24">
                <h2 className="text-2xl font-bold text-foreground md:text-3xl">{section.title}</h2>
                <GuideBlocks blocks={section.blocks} />
              </section>
            ))}
          </article>

          <aside className="max-lg:order-first">
            <nav aria-label="Contenuti della guida" className="lg:sticky lg:top-24">
              <h2 className="font-bold text-foreground">In questa guida</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {guide.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className="text-muted underline-offset-4 hover:text-accent hover:underline">{section.title}</a>
                  </li>
                ))}
                <li>
                  <a href="#domande" className="text-muted underline-offset-4 hover:text-accent hover:underline">Domande frequenti</a>
                </li>
              </ul>
            </nav>
          </aside>
        </div>

        <ProductRow title={guide.productsTitle} subtitle={guide.productsSubtitle} products={products} />

        <section id="domande" className="mb-14 scroll-mt-24">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Domande frequenti</h2>
          <dl className="mt-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
            {guide.faq.map((item) => (
              <div key={item.question}>
                <dt className="font-semibold text-foreground">{item.question}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{item.answer}</dd>
              </div>
            ))}
          </dl>
          <a
            href={whatsappUrl(`Ciao, ho letto la guida «${guide.label}» e ho una domanda: `)}
            target="_blank"
            rel="noopener noreferrer"
            data-umami-event="guide_whatsapp"
            data-umami-event-guide={guide.slug}
            className="mt-8 inline-flex items-center justify-center rounded-full border border-border px-6 py-3 font-semibold text-foreground hover:border-accent/40"
          >
            Fai un&apos;altra domanda su WhatsApp
          </a>
        </section>

        <div className="grid gap-10 border-t border-border pt-10 md:grid-cols-2">
          <section>
            <h2 className="text-lg font-bold text-foreground">Altre guide</h2>
            <ul className="mt-3 space-y-2">
              {GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
                <li key={g.slug}>
                  <Link href={`/guide/${g.slug}`} className="text-accent underline-offset-4 hover:underline">{g.label}</Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-bold text-foreground">Fonti</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-muted underline underline-offset-4 hover:text-accent">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
