import ProductCard from "@/components/ProductCard";
import type { Product } from "@/data/products";

/** Griglia di prodotti acquistabili dentro le pagine informative. */
export default function ProductRow({ title, subtitle, products }: { title: string; subtitle?: string; products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <section id="prodotti" className="mb-14 scroll-mt-24">
      <h2 className="text-2xl font-bold text-foreground md:text-3xl">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
