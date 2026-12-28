import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { productBrandName } from "@/lib/product-seo";
import { minOrderTotal } from "@/lib/volume-pricing";

const DEFAULT_OG_IMAGE = "/nfc.png";

export function absoluteUrl(path = "/"): string {
  const base = SITE.url.replace(/\/$/, "");
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export const NO_INDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: { index: false, follow: false },
};

export function noIndexMetadata(title: string): Metadata {
  return {
    title: { absolute: title },
    robots: NO_INDEX_ROBOTS,
  };
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noIndex?: boolean;
  /** Solo per gli articoli: date ISO di prima pubblicazione e ultimo aggiornamento. */
  article?: { publishedTime: string; modifiedTime: string };
}

export function buildPageMetadata({
  title,
  description,
  path,
  image,
  noIndex = false,
  article,
}: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const ogImage = image || DEFAULT_OG_IMAGE;
  const baseTitle = title.replace(/\s*\|\s*(NFC Facile|Shop NFC Bitora|Shop NFC)\s*$/i, "").trim();
  const fullTitle = `${baseTitle} | ${SITE.name}`;

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      ...(article ? { type: "article" as const, ...article } : { type: "website" as const }),
      locale: "it_IT",
      url,
      siteName: SITE.name,
      title: fullTitle,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
    ...(noIndex ? { robots: NO_INDEX_ROBOTS } : {}),
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Identificativo unico del negozio: tutte le pagine rimandano alla stessa entità. */
const ORGANIZATION_ID = absoluteUrl("/#organization");

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": ORGANIZATION_ID,
    name: SITE.name,
    legalName: SITE.legalName,
    vatID: `IT${SITE.vat}`,
    url: absoluteUrl("/"),
    logo: absoluteUrl(SITE.logo),
    email: SITE.email,
    telephone: SITE.phoneTel,
    address: {
      "@type": "PostalAddress",
      addressLocality: SITE.addressLine,
      addressRegion: "TO",
      postalCode: "10022",
      addressCountry: "IT",
    },
    parentOrganization: { "@type": "Organization", name: "Bitora", url: `${SITE.parentUrl}/` },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: absoluteUrl("/"),
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export interface ProductSchemaInput {
  name: string;
  description: string;
  slug: string;
  image?: string | null;
  sku?: string | null;
  ean13?: string | null;
  brand?: string | null;
  /** Prezzo al pezzo, IVA inclusa. */
  price: number;
  /** Pezzi minimi per ordine: il prezzo dichiarato è quello del lotto minimo. */
  minQuantity: number;
  shippingCost: number;
  inStock: boolean;
  categoryName?: string;
  /** Chip montati: il produttore del chip va qui, non nel marchio del prodotto. */
  chips?: { name: string; memory?: string | null }[];
}

export function productJsonLd(input: ProductSchemaInput) {
  const images = input.image ? [absoluteUrl(input.image)] : [absoluteUrl(DEFAULT_OG_IMAGE)];
  const sku = input.sku?.trim();
  const gtin = input.ean13?.trim();

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    image: images,
    sku: sku && sku.toLowerCase() !== "null" ? sku : undefined,
    gtin13: gtin && gtin.length === 13 ? gtin : undefined,
    brand: { "@type": "Brand", name: productBrandName(input.brand) },
    category: input.categoryName,
    additionalProperty: input.chips?.length
      ? input.chips.map((chip) => ({
          "@type": "PropertyValue",
          name: "Chip NFC",
          value: chip.memory ? `${chip.name}, ${chip.memory}` : chip.name,
        }))
      : undefined,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/products/${input.slug}`),
      priceCurrency: "EUR",
      price: minOrderTotal(input.price, input.minQuantity).toFixed(2),
      ...(input.minQuantity > 1
        ? {
            eligibleQuantity: {
              "@type": "QuantitativeValue",
              minValue: input.minQuantity,
              unitCode: "C62",
            },
          }
        : {}),
      itemCondition: "https://schema.org/NewCondition",
      availability: input.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "OnlineStore", "@id": ORGANIZATION_ID, name: SITE.name },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: input.shippingCost.toFixed(2),
          currency: "EUR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "IT",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 7,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 4,
            unitCode: "DAY",
          },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IT",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/ReturnShippingFees",
      },
    },
  };
}

export interface CollectionSchemaInput {
  name: string;
  description: string;
  path: string;
  products: { name: string; slug: string; image?: string | null }[];
}

export function collectionPageJsonLd(input: CollectionSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.products.length,
      itemListElement: input.products.slice(0, 20).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/products/${p.slug}`),
        name: p.name,
        image: p.image ? absoluteUrl(p.image) : undefined,
      })),
    },
  };
}

export interface ChipPageSchemaInput {
  name: string;
  description: string;
  slug: string;
  products: { name: string; slug: string }[];
}

export function chipPageJsonLd(input: ChipPageSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Prodotti con chip ${input.name}`,
    description: input.description,
    url: absoluteUrl(`/chip/${input.slug}`),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.products.length,
      itemListElement: input.products.slice(0, 20).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/products/${p.slug}`),
        name: p.name,
      })),
    },
  };
}

export function faqPageJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export interface ArticleSchemaInput {
  headline: string;
  description: string;
  path: string;
  image: string;
  publishedAt: string;
  updatedAt: string;
  sources: readonly { url: string }[];
}

export function articleJsonLd(input: ArticleSchemaInput) {
  const publisher = { "@type": "OnlineStore", "@id": ORGANIZATION_ID, name: SITE.name, url: absoluteUrl("/") };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    image: absoluteUrl(input.image),
    inLanguage: "it",
    mainEntityOfPage: absoluteUrl(input.path),
    datePublished: input.publishedAt,
    dateModified: input.updatedAt,
    author: publisher,
    publisher,
    citation: input.sources.map((s) => s.url),
  };
}
