"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
  // Nelle schede prodotto coprirebbe i pulsanti d'acquisto in basso
  const onProduct = usePathname().startsWith("/products/");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Torna all'inizio"
      className={`${onProduct ? "hidden xl:block " : ""}fixed bottom-6 right-6 z-30 p-3 rounded-full border border-border bg-surface text-foreground shadow-md transition-all duration-300 hover:bg-surface-hover hover:-translate-y-0.5 active:scale-95 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}
