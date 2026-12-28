import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products, categories, chips, productChips } from "@/db/schema";
import { SITE } from "@/lib/site";
import { USE_CASES } from "@/lib/use-cases";
import { GUIDES } from "@/lib/guides";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = SITE.url.replace(/\/$/, "");
  const db = getDb();

  // lastModified solo dove c'è una data vera: se è sempre "adesso" Google la ignora.
  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/tag-nfc`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/tag-nfc-personalizzati`, changeFrequency: "weekly", priority: 0.9 },
    ...USE_CASES.map((u) => ({
      url: `${siteUrl}/soluzioni/${u.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    { url: `${siteUrl}/guide`, changeFrequency: "monthly", priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: `${siteUrl}/guide/${g.slug}`,
      lastModified: g.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${siteUrl}/assistente`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/preventivo`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/assistenza`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/come-acquistare`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/resi`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/cookie-policy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const [prodRows, catRows, chipRows, chipLinks] = await Promise.all([
      db
        .select({ id: products.id, slug: products.slug, categoryId: products.categoryId, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.active, true)),
      db
        .select({ id: categories.id, slug: categories.slug })
        .from(categories)
        .where(eq(categories.active, true)),
      db
        .select({ id: chips.id, slug: chips.slug })
        .from(chips)
        .where(eq(chips.active, true)),
      db.select({ productId: productChips.productId, chipId: productChips.chipId }).from(productChips),
    ]);

    /** Le pagine elenco cambiano quando cambia uno dei prodotti che mostrano. */
    const latest = (rows: typeof prodRows): Date | undefined =>
      rows.length ? new Date(Math.max(...rows.map((p) => p.updatedAt.getTime()))) : undefined;
    const chipProductIds = (chipId: number) =>
      new Set(chipLinks.filter((l) => l.chipId === chipId).map((l) => l.productId));

    const productPages: MetadataRoute.Sitemap = prodRows.map((p) => ({
      url: `${siteUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

    const categoryPages: MetadataRoute.Sitemap = catRows.map((c) => ({
      url: `${siteUrl}/categories/${c.slug}`,
      lastModified: latest(prodRows.filter((p) => p.categoryId === c.id)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    const chipPages: MetadataRoute.Sitemap = chipRows.map((c) => {
      const ids = chipProductIds(c.id);
      return {
        url: `${siteUrl}/chip/${c.slug}`,
        lastModified: latest(prodRows.filter((p) => ids.has(p.id))),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    });

    return [...staticPages, ...categoryPages, ...chipPages, ...productPages];
  } catch {
    return staticPages;
  }
}
