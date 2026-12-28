import { getProducts, type ProductWithCategory } from "@/lib/products";
import { productBrandName } from "@/lib/product-seo";
import { SITE } from "@/lib/site";
import { calculateShippingCost, getShippingConfig, type ShippingConfig } from "@/lib/shipping";
import { minOrderTotal } from "@/lib/volume-pricing";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeTsv(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ").trim();
}

function googleProductCategoryForSlug(categorySlug: string): string {
  switch (categorySlug) {
    case "lettori-nfc":
      return "Electronics > Computers > Computer Accessories";
    case "braccialetti-nfc":
      return "Business & Industrial > Retail > Identification Wristbands";
    default:
      return "Electronics > Electronics Accessories";
  }
}

export function buildMerchantFeedItems(products: ProductWithCategory[], shipping: ShippingConfig) {
  const siteUrl = (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_APP_URL
    : "https://shopnfc.bitora.it"
  ).replace(/\/$/, "");

  return products.map((product) => {
    const id = product.sku?.trim() || `NFC-${product.id}`;
    const minQuantity = product.minQuantity;
    const baseTitle = (product.name_it || product.name).trim();
    // Google vuole prezzo e titolo di ciò che si può davvero comprare: il lotto minimo.
    const title = minQuantity > 1 ? `${baseTitle} - ${minQuantity} pezzi` : baseTitle;
    const shortDesc = (product.descriptionShort_it || product.descriptionShort || "").trim();
    const longDesc = (product.description_it || product.description || "").trim();
    const description =
      longDesc && shortDesc && !longDesc.startsWith(shortDesc)
        ? `${shortDesc} ${longDesc}`
        : longDesc || shortDesc || `${title} — disponibile su ${SITE.name}.`;

    const link = `${siteUrl}/products/${product.slug}`;
    const primaryImagePath = product.image || product.images[0]?.image_url || "/nfc.png";
    const imageLink = primaryImagePath.startsWith("http")
      ? primaryImagePath
      : `${siteUrl}${primaryImagePath.startsWith("/") ? primaryImagePath : `/${primaryImagePath}`}`;

    const additionalImages = product.images
      .slice(1)
      .map((img) =>
        img.image_url.startsWith("http")
          ? img.image_url
          : `${siteUrl}${img.image_url.startsWith("/") ? img.image_url : `/${img.image_url}`}`
      );

    const availability = product.stockQuantity >= minQuantity ? "in_stock" : "out_of_stock";
    const price = `${minOrderTotal(product.price, minQuantity).toFixed(2)} EUR`;
    const lotWeight = Math.max((product.weight ?? 0) * minQuantity, 0.01);
    const brand = productBrandName(product.brand);
    const mpn = product.sku?.trim() || `BITORA-${product.id}`;
    const gtin = product.ean13?.trim() && product.ean13.trim().length >= 8 ? product.ean13.trim() : null;
    const productType = `NFC > ${product.category}`;
    const googleProductCategory = googleProductCategoryForSlug(product.categorySlug);
    const shippingWeight = `${lotWeight.toFixed(3)} kg`;

    return {
      id,
      title,
      description,
      link,
      imageLink,
      additionalImages,
      availability,
      price,
      condition: "new" as const,
      brand,
      mpn,
      gtin,
      identifierExists: "yes" as const,
      productType,
      googleProductCategory,
      shippingCountry: "IT",
      shippingPrice: `${calculateShippingCost(lotWeight, "italy", shipping).toFixed(2)} EUR`,
      unitPricingMeasure: minQuantity > 1 ? `${minQuantity} ct` : null,
      shippingWeight,
    };
  });
}

export function renderMerchantXml(products: ProductWithCategory[], shipping: ShippingConfig): string {
  const siteUrl = (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_APP_URL
    : "https://shopnfc.bitora.it"
  ).replace(/\/$/, "");
  const items = buildMerchantFeedItems(products, shipping);

  const xmlItems = items
    .map((item) => {
      const lines = [
        `    <item>`,
        `      <g:id>${escapeXml(item.id)}</g:id>`,
        `      <g:title>${escapeXml(item.title)}</g:title>`,
        `      <g:description>${escapeXml(item.description)}</g:description>`,
        `      <g:link>${escapeXml(item.link)}</g:link>`,
        `      <g:image_link>${escapeXml(item.imageLink)}</g:image_link>`,
        ...item.additionalImages.map(
          (url) => `      <g:additional_image_link>${escapeXml(url)}</g:additional_image_link>`
        ),
        `      <g:condition>${item.condition}</g:condition>`,
        `      <g:availability>${item.availability}</g:availability>`,
        `      <g:price>${escapeXml(item.price)}</g:price>`,
        ...(item.unitPricingMeasure
          ? [
              `      <g:unit_pricing_measure>${item.unitPricingMeasure}</g:unit_pricing_measure>`,
              `      <g:unit_pricing_base_measure>1 ct</g:unit_pricing_base_measure>`,
            ]
          : []),
        `      <g:brand>${escapeXml(item.brand)}</g:brand>`,
        `      <g:mpn>${escapeXml(item.mpn)}</g:mpn>`,
        ...(item.gtin ? [`      <g:gtin>${escapeXml(item.gtin)}</g:gtin>`] : []),
        `      <g:identifier_exists>${item.identifierExists}</g:identifier_exists>`,
        `      <g:google_product_category>${escapeXml(item.googleProductCategory)}</g:google_product_category>`,
        `      <g:product_type>${escapeXml(item.productType)}</g:product_type>`,
        `      <g:shipping_weight>${escapeXml(item.shippingWeight)}</g:shipping_weight>`,
        `      <g:shipping>`,
        `        <g:country>${item.shippingCountry}</g:country>`,
        `        <g:service>Corriere Espresso</g:service>`,
        `        <g:price>${escapeXml(item.shippingPrice)}</g:price>`,
        `      </g:shipping>`,
        `    </item>`,
      ];
      return lines.join("\n");
    })
    .join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">`,
    `  <channel>`,
    `    <title>${escapeXml(SITE.name)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>${escapeXml(`${SITE.name} — ${SITE.tagline}`)}</description>`,
    xmlItems,
    `  </channel>`,
    `</rss>`,
    ``,
  ].join("\n");
}

export function renderMerchantTsv(products: ProductWithCategory[], shipping: ShippingConfig): string {
  const items = buildMerchantFeedItems(products, shipping);
  const headers = [
    "id",
    "title",
    "description",
    "link",
    "image_link",
    "availability",
    "price",
    "condition",
    "brand",
    "mpn",
    "gtin",
    "identifier_exists",
    "google_product_category",
    "product_type",
    "shipping_weight",
    "shipping(country:service:price)",
  ];

  const rows = items.map((item) =>
    [
      escapeTsv(item.id),
      escapeTsv(item.title),
      escapeTsv(item.description),
      escapeTsv(item.link),
      escapeTsv(item.imageLink),
      escapeTsv(item.availability),
      escapeTsv(item.price),
      escapeTsv(item.condition),
      escapeTsv(item.brand),
      escapeTsv(item.mpn),
      escapeTsv(item.gtin ?? ""),
      escapeTsv(item.identifierExists),
      escapeTsv(item.googleProductCategory),
      escapeTsv(item.productType),
      escapeTsv(item.shippingWeight),
      `IT:Corriere Espresso:${item.shippingPrice}`,
    ].join("\t")
  );

  return [headers.join("\t"), ...rows, ""].join("\n");
}

export async function generateDynamicMerchantXml(): Promise<string> {
  const [{ products }, shipping] = await Promise.all([getProducts(), getShippingConfig()]);
  return renderMerchantXml(products, shipping);
}
