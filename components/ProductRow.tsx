import ProductCard from "@/components/ProductCard";
import type { Product } from "@/data/products";

/** Griglia di prodotti acquistabili dentro le pagine informative. */
export default function ProductRow({ title, subtitle, products }: { title: string; subtitle?: string; products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <section id="prodotti" className="mb-14 scroll-mt-24">
      <h2 className="text-xl font-bold text-foreground md:text-2xl">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </div>
    </section>
  );
}
