export const SITE = {
  name: "NFC Facile",
  shortName: "NFC Facile",
  tagline: "Tag, tessere, braccialetti e lettori NFC già programmati",
  url: process.env.NEXT_PUBLIC_APP_URL || "https://shopnfc.bitora.it",
  legalName: "Bitora di Denis Cazzulo",
  vat: "13359170019",
  email: "info@bitora.it",
  phone: "351 497 9670",
  phoneTel: "+393514979670",
  whatsapp: "393514979670",
  addressLine: "Carmagnola",
  addressCity: "10022 Carmagnola (TO)",
  mapsQuery: "Bitora+Carmagnola+TO",
  bankHolder: "Denis Cazzulo",
  iban: "IT76S0708461620000000920491",
  logo: "/nfc-facile-icon.svg",
  /** Link diretto "Scrivi una recensione" di Google (Business Profile → Chiedi recensioni).
   *  Finché non è impostato si apre la scheda Bitora su Google Maps. */
  reviewUrl:
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
    "https://www.google.com/maps/search/?api=1&query=Bitora+Carmagnola+TO",
  parentUrl: "https://bitora.it",
  parentName: "bitora.it",
} as const;

export const BRANDS = [
  "NXP NTAG",
  "MIFARE",
  "DESFire",
  "ICODE",
  "Fudan",
] as const;
