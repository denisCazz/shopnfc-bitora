"use client";

import Script from "next/script";

const UMAMI_WEBSITE_ID = "92a43f68-efe0-42d0-acd4-88c198507cf1";

// Umami è cookieless e non raccoglie dati personali: si carica sempre,
// così visite e conversioni si misurano anche senza consenso ai cookie.
export default function UmamiAnalytics() {
  return (
    <Script
      src="https://umami.bitora.it/script.js"
      data-website-id={UMAMI_WEBSITE_ID}
      strategy="afterInteractive"
    />
  );
}
