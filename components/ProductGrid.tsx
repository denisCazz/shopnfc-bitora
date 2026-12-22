"use client";

import { useState, useEffect } from "react";
import ProductCard from "./ProductCard";
import type { Product } from "@/data/products";
import { PackageOpen, ChevronDown } from "lucide-react";
import { useLocale } from "@/lib/locale-context";

const PAGE_SIZE = 12;

export default function ProductGrid({
  activeCategory,
  activeChipId,
  products,
}: {
  activeCategory: string | null;
  activeChipId?: number | null;
  products: Product[];
}) {
  const { t } = useLocale();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategory, activeChipId]);

  let filtered = activeCategory
    ? products.filter((p) => p.categorySlug === activeCategory)
    : products;

  if (activeChipId != null) {
    filtered = filtered.filter((p) => p.compatibleChipIds?.includes(activeChipId));
  }

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="flex-1 min-w-0">
      <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 md:gap-y-12 xl:grid-cols-4">
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center mt-8">
          <button
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full border-2 border-foreground bg-surface text-sm font-bold text-foreground hover:bg-stone-50 dark:hover:bg-stone-800/50 hover:border-accent/30 transition-colors duration-200"
          >
            <ChevronDown className="w-4 h-4" />
            {t("grid.load_more")}
          </button>
        </div>
      )}

      {filtered.length > 0 && (
        <p className="mt-6 text-center text-xs text-muted">{t("grid.price_note")}</p>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-20">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-border flex items-center justify-center">
            <PackageOpen className="w-7 h-7 text-muted/40" />
          </div>
          <p className="text-foreground text-lg font-medium">
            {t("grid.empty")}
          </p>
          <p className="text-muted text-sm mt-2">
            {t("grid.empty.hint")}
          </p>
        </div>
      )}
    </div>
  );
}
