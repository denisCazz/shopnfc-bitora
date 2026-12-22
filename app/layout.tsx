import type { Metadata, Viewport } from "next";
import { Gabarito, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import AppProviders from "@/components/AppProviders";
import EnvBanner from "@/components/EnvBanner";
import { SITE } from "@/lib/site";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });

const siteUrl = SITE.url;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE.name} | Tag, card e lettori NFC`,
    template: `%s | ${SITE.name}`,
  },
  description:
    "NFC Facile: sticker, tessere, braccialetti, tag industriali, gadget e lettori. Programmazione inclusa. Spedizione soggetta a disponibilità, solitamente entro 7 giorni.",
  keywords:
    "nfc facile, tag nfc, tessere nfc, tessere nfc personalizzate, sticker nfc, braccialetti nfc, lettori nfc, ntag213, mifare, tag nfc programmati",
  authors: [{ name: SITE.legalName }],
  creator: SITE.legalName,
  icons: {
    icon: [
      { url: "/nfc-facile-icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/nfc-facile-icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: siteUrl,
    siteName: SITE.name,
    title: `${SITE.name} | Tag, card e lettori NFC`,
    description:
      "NFC Facile: sticker, tessere, braccialetti, tag industriali e lettori. Programmazione inclusa.",
    images: [
      {
        url: "/nfc.png",
        width: 1200,
        height: 630,
        alt: SITE.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | Tag, card e lettori NFC`,
    description: "NFC Facile: sticker, tessere, braccialetti e lettori.",
    images: ["/nfc.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className={`${hanken.variable} ${gabarito.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('shopnfc_theme_v2');if(t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`,
          }}
        />
      </head>
      <body className="antialiased">
        <EnvBanner />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
