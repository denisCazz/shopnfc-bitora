import type { Product } from "@/data/products";
import { getProducts, type ProductWithCategory } from "@/lib/products";

/** Riduce un prodotto del catalogo ai campi usati da ProductCard. */
export function toCardProduct(p: ProductWithCategory): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.descriptionShort || p.description,
    price: p.price,
    category: p.category,
    categorySlug: p.categorySlug,
    image: p.image,
    weight: p.weight,
    stockQuantity: p.stockQuantity,
    minQuantity: p.minQuantity,
    name_it: p.name_it,
    name_en: p.name_en,
    name_fr: p.name_fr,
    name_es: p.name_es,
  };
}

/** Prodotti attivi per slug, nell'ordine richiesto. Gli slug non più a catalogo vengono saltati. */
export async function getCardProductsBySlug(slugs: readonly string[]): Promise<Product[]> {
  const { products } = await getProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return slugs.flatMap((s) => {
    const p = bySlug.get(s);
    return p ? [toCardProduct(p)] : [];
  });
}
