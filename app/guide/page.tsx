import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import LandingHeader from "@/components/LandingHeader";
import { getUser } from "@/lib/auth";
import { GUIDES } from "@/lib/guides";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { USE_CASES } from "@/lib/use-cases";

const TITLE = "Guide ai tag NFC";
const DESCRIPTION =
  "Quale chip scegliere, come usare i tag sul metallo, quali telefoni li leggono, come programmarli e quando basta un QR code: risposte chiare prima di ordinare.";

export const metadata = buildPageMetadata({ title: `${TITLE}: chip, metallo, telefoni`, description: DESCRIPTION, path: "/guide" });

export default async function GuidesPage() {
  const user = await getUser();
  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guide", path: "/guide" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl("/guide"),
            mainEntity: {
              "@type": "ItemList",
              itemListElement: GUIDES.map((g, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: absoluteUrl(`/guide/${g.slug}`),
                name: g.h1,
              })),
            },
          },
        ]}
      />
      <LandingHeader user={user} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pt-8 pb-16 md:px-8">
        <nav aria-label="Percorso" className="mb-6 text-xs text-muted lowercase">
          <Link href="/" className="hover:text-accent">home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-foreground">guide</span>
        </nav>
        <h1 className="text-4xl font-extrabold leading-none tracking-tight text-foreground md:text-6xl">{TITLE}</h1>
        <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">
          Le domande che ci fate prima di ordinare, con la risposta subito e i dettagli per chi li vuole.
        </p>

        <ul className="mt-10 divide-y divide-border border-y border-border md:mt-14">
          {GUIDES.map((g) => (
            <li key={g.slug} className="grid gap-x-12 gap-y-2 py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:py-9">
              <h2 className="text-2xl font-bold leading-tight md:text-3xl">
                <Link href={`/guide/${g.slug}`} className="text-foreground decoration-signal decoration-4 underline-offset-4 hover:underline">
                  {g.label}
                </Link>
              </h2>
              <p className="leading-relaxed text-muted">{g.answer}</p>
            </li>
          ))}
        </ul>

        <section className="mt-14">
          <h2 className="text-lg font-bold text-foreground">Oppure parti da quello che vuoi fare</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {USE_CASES.map((u) => (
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
