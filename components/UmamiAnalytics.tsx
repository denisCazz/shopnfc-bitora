"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const UMAMI_WEBSITE_ID = "92a43f68-efe0-42d0-acd4-88c198507cf1";

// Umami è cookieless e non raccoglie dati personali: si carica sempre,
// così visite e conversioni si misurano anche senza consenso ai cookie.
// Il pannello admin non viene tracciato (vedi anche excludeThisBrowserFromUmami).
export default function UmamiAnalytics() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return (
    <Script
      src="https://umami.bitora.it/script.js"
      data-website-id={UMAMI_WEBSITE_ID}
      strategy="afterInteractive"
    />
  );
}

/**
 * Chiamata dal pannello admin: marca questo browser come "interno" così
 * Umami smette di contare anche le visite alle pagine pubbliche.
 */
export function excludeThisBrowserFromUmami() {
  try {
    localStorage.setItem("umami.disabled", "1");
  } catch {
    /* ignore */
  }
}
