import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { getCategories } from "@/lib/categories";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products, productChips, chips } from "@/db/schema";
import { getUser } from "@/lib/auth";
import Footer from "@/components/Footer";
import ProductDetailClient from "./ProductDetailClient";
import AddToCartButton from "@/components/AddToCartButton";
import ElectronicBoardCartSection from "@/components/ElectronicBoardCartSection";
import PrintOptionsCartSection from "@/components/PrintOptionsCartSection";
import { productNeedsBoardProgrammingOption } from "@/lib/product-board-options";
import { productNeedsPrintOption } from "@/lib/print-options";
import { getPrintConfig } from "@/lib/print-options-server";
import { getItalyShippingFrom } from "@/lib/shipping";
import PriceDisplay from "@/components/PriceDisplay";
import ProductVatLabel from "@/components/ProductVatLabel";
import TranslatedText from "@/components/TranslatedText";
import LocalizedText from "@/components/LocalizedText";
import ProductImageCarousel from "@/components/ProductImageCarousel";
import { quoteFormatForCategory } from "@/lib/quote-request";
import { Sparkles } from "lucide-react";
import { buildPageMetadata, breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import DeliveryEstimate from "@/components/product/DeliveryEstimate";
import BuyBoxTrust from "@/components/product/BuyBoxTrust";
import MobileBuyBar from "@/components/product/MobileBuyBar";
import { getUseCaseForProduct } from "@/lib/use-cases";
import AddOnProducts from "@/components/product/AddOnProducts";

export async function generateStaticParams() {
  const db = getDb();
  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.active, true));
  return rows.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Prodotto non trovato" };
  const title = product.metaTitle?.trim() || product.name;
  const description =
    product.metaDescription?.trim() ||
    product.descriptionShort ||
    product.description ||
    `${product.name} — tag NFC per aziende su NFC Facile.`;
  return buildPageMetadata({
    title,
    description,
    path: `/products/${slug}`,
    image: product.image,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, user, categories, compatibleStoves, printConfig, shippingCost] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId, 4),
    getUser(),
    getCategories(),
    getDb()
      .select({ id: chips.id, nameIt: chips.nameIt, nameEn: chips.nameEn, nameFr: chips.nameFr, nameEs: chips.nameEs, slug: chips.slug })
      .from(productChips)
      .innerJoin(chips, eq(productChips.chipId, chips.id))
      .where(eq(productChips.productId, product.id)),
    getPrintConfig(),
    getItalyShippingFrom((product.weight ?? 0) * product.minQuantity),
  ]);

  const productName = product.name_it || product.name;
  const quoteFormat = quoteFormatForCategory(product.categorySlug);
  const productDescription = product.descriptionShort || product.description;
  const inStock = product.stockQuantity > 0;
  const useCase = getUseCaseForProduct(product.slug);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: product.category, path: `/categories/${product.categorySlug}` },
            { name: productName, path: `/products/${product.slug}` },
          ]),
          productJsonLd({
            name: productName,
            description: productDescription,
            slug: product.slug,
            image: product.image,
            sku: product.sku,
            ean13: product.ean13,
            brand: product.brand,
            price: product.price,
            minQuantity: product.minQuantity,
            shippingCost,
            inStock,
            categoryName: product.category,
          }),
        ]}
      />
      <ProductDetailClient user={user} categories={categories}>
        <main className="flex-1 max-w-[1200px] mx-auto w-full px-5 md:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-muted mb-6 overflow-x-auto scrollbar-none lowercase">
            <Link href="/" className="hover:text-accent transition-colors shrink-0"><TranslatedText k="breadcrumb.home" /></Link>
            <span className="text-border shrink-0">/</span>
            <Link href={`/categories/${product.categorySlug}`} className="hover:text-accent transition-colors shrink-0">
              <TranslatedText k={`cat.${product.categorySlug}`} />
            </Link>
            <span className="text-border shrink-0">/</span>
            <span className="text-foreground font-medium truncate">
              <LocalizedText
                it={product.name_it}
                en={product.name_en}
                fr={product.name_fr}
                es={product.name_es}
                fallback={product.name}
              />
            </span>
          </nav>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_1fr] lg:gap-x-12">
            {/* Images */}
            <div className="lg:col-start-1 lg:row-start-1">
              {product.images.length > 0 ? (
                <ProductImageCarousel
                  images={product.images}
                  productName={product.name}
                />
              ) : (
                <div className="relative aspect-square bg-photo rounded-2xl border border-border overflow-hidden">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover mix-blend-multiply"
                      priority
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-4xl font-bold text-muted/20">{product.name.charAt(0)}</span>
                    </div>
                  )}
                </div>
              )}
              {(product.images.length > 0 || product.image) && (
                <TranslatedText
                  k="product.image_disclaimer"
                  as="p"
                  className="mt-3 text-xs text-muted leading-relaxed"
                />
              )}
            </div>

            {/* Buy box a destra su desktop (non sticky: con la personalizzazione è più alto dello schermo) */}
            <aside className="lg:col-start-2 lg:row-start-1 lg:row-span-2">
              <div className="space-y-4">
                <div>
                  <Link
                    href={`/categories/${product.categorySlug}`}
                    className="inline-block px-3 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-accent text-xs font-medium mb-3 hover:underline"
                  >
                    <TranslatedText k={`cat.${product.categorySlug}`} />
                  </Link>
                  <h1 className="text-3xl lg:text-4xl font-bold text-foreground leading-[1.05] tracking-tight">
                    <LocalizedText
                      it={product.name_it}
                      en={product.name_en}
                      fr={product.name_fr}
                      es={product.name_es}
                      fallback={product.name}
                    />
                  </h1>
                  {product.sku && product.sku.trim().toLowerCase() !== "null" && product.sku.trim() !== "" && (
                    <p className="mt-1 text-xs text-muted">SKU: <span className="font-mono">{product.sku.trim()}</span></p>
                  )}
                </div>

                <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
                  <div>
                    <div className="font-display text-4xl font-bold text-foreground tabular-nums">
                      <PriceDisplay price={product.price} />
                    </div>
                    <ProductVatLabel
                      minQuantity={product.minQuantity}
                      sku={product.sku}
                      slug={product.slug}
                      name={product.name_it || product.name}
                    />
                  </div>

                  <p className={`flex items-center gap-2 text-sm font-semibold ${inStock ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                    <span className={`h-2 w-2 rounded-full ${inStock ? "bg-emerald-500" : "bg-red-500"}`} />
                    {inStock
                      ? product.stockQuantity < 100
                        ? `Disponibile · ${product.stockQuantity} pz in magazzino`
                        : "Disponibile"
                      : "Esaurito"}
                  </p>

                  <DeliveryEstimate inStock={inStock} shippingFrom={shippingCost} />

                  <div id="acquista" className="scroll-mt-24">
                    <div className="w-full">
                      {productNeedsBoardProgrammingOption({
                        categorySlug: product.categorySlug,
                        name_it: product.name_it || product.name,
                      }) ? (
                        <ElectronicBoardCartSection
                          showBuyNow
                          compatibleStoves={compatibleStoves}
                          product={{
                            id: product.id,
                            name: product.name,
                            name_it: product.name_it,
                            name_en: product.name_en,
                            name_fr: product.name_fr,
                            name_es: product.name_es,
                            sku: product.sku,
                            slug: product.slug,
                            price: product.price,
                            image: product.image,
                            weight: product.weight,
                            stockQuantity: product.stockQuantity,
                            minQuantity: product.minQuantity,
                          }}
                        />
                      ) : productNeedsPrintOption({ categorySlug: product.categorySlug }) ? (
                        <PrintOptionsCartSection
                          showBuyNow
                          printPrices={printConfig.prices}
                          product={{
                            id: product.id,
                            name: product.name,
                            name_it: product.name_it,
                            name_en: product.name_en,
                            name_fr: product.name_fr,
                            name_es: product.name_es,
                            sku: product.sku,
                            slug: product.slug,
                            price: product.price,
                            image: product.image,
                            weight: product.weight,
                            stockQuantity: product.stockQuantity,
                            minQuantity: product.minQuantity,
                          }}
                        />
                      ) : (
                        <AddToCartButton
                          showBuyNow
                          product={{
                            id: product.id,
                            name: product.name,
                            name_it: product.name_it,
                            name_en: product.name_en,
                            name_fr: product.name_fr,
                            name_es: product.name_es,
                            sku: product.sku,
                            slug: product.slug,
                            categorySlug: product.categorySlug,
                            price: product.price,
                            image: product.image,
                            weight: product.weight,
                            stockQuantity: product.stockQuantity,
                            minQuantity: product.minQuantity,
                          }}
                        />
                      )}
                    </div>

                  </div>
                </div>

                <BuyBoxTrust
                  programmable={product.categorySlug !== "lettori-nfc"}
                  warrantyText={product.categorySlug === "resistenze-accensione" ? "Garanzia 2 anni (accensione)" : "Garanzia 2 anni"}
                />
                {quoteFormat && !productNeedsPrintOption({ categorySlug: product.categorySlug }) && (
                  <Link
                    href={`/assistente?prodotto=${encodeURIComponent(product.slug)}&formato=${quoteFormat}`}
                    className="group flex items-center gap-4 rounded-2xl border border-sky-200/70 dark:border-sky-800/50 bg-gradient-to-r from-sky-50 to-white dark:from-sky-950/40 dark:to-transparent p-4 hover:border-accent/50 transition-colors"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground group-hover:text-accent">
                        Hai dubbi su quantità o configurazione? L&apos;AI ti prepara il carrello
                      </span>
                      <span className="block text-sm text-muted">
                        Descrivi il tuo progetto: l&apos;assistente AI pre-compila gli articoli esatti pronti da acquistare subito.
                      </span>
                    </span>
                  </Link>
                )}

              </div>
            </aside>

            {/* Descrizione */}
            <div className="lg:col-start-1 lg:row-start-2 space-y-6">
              <section>
                <h2 className="mb-3 text-2xl font-bold text-foreground">Descrizione</h2>
                <p className="text-muted leading-relaxed whitespace-pre-line">
                  <LocalizedText
                    it={product.description_it || product.descriptionShort_it}
                    en={product.description_en || product.descriptionShort_en}
                    fr={product.description_fr || product.descriptionShort_fr}
                    es={product.description_es || product.descriptionShort_es}
                    fallback={product.description || product.descriptionShort}
                  />
                </p>
              </section>
              {compatibleStoves.length > 0 && (
                <div className="bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200/60 dark:border-sky-800/40 rounded-xl p-4">
                  <p className="text-xs font-semibold text-muted mb-2">Chip compatibili</p>
                  <div className="flex flex-wrap gap-2">
                    {compatibleStoves.map((s) => (
                      <Link
                        key={s.id}
                        href={`/chip/${s.slug}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-background border border-border text-sm text-foreground hover:border-accent/40 transition-colors"
                      >
                        <LocalizedText it={s.nameIt} en={s.nameEn ?? undefined} fr={s.nameFr ?? undefined} es={s.nameEs ?? undefined} fallback={s.nameIt} />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {useCase && (
                <Link
                  href={`/soluzioni/${useCase.slug}`}
                  data-umami-event="product_use_case"
                  data-umami-event-use={useCase.slug}
                  className="group block"
                >
                  <span className="relative block aspect-[16/9] overflow-hidden rounded-3xl bg-photo">
                    <Image src={useCase.photo.src} alt={useCase.photo.alt} fill sizes="(max-width: 1024px) 100vw, 660px" className="object-cover" />
                  </span>
                  <span className="mt-3 block font-display text-xl font-bold text-foreground">{useCase.label}</span>
                  <span className="mt-1 block font-semibold text-accent underline underline-offset-4">Guarda come si usa</span>
                  <span className="mt-1 block text-xs text-muted">Immagine illustrativa.</span>
                </Link>
              )}
            </div>
          </div>

          <AddOnProducts products={related} />
        </main>
        <MobileBuyBar price={product.price} minQuantity={product.minQuantity} inStock={inStock} />
      </ProductDetailClient>
      <Footer />
    </div>
  );
}
