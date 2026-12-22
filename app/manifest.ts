import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NFC Facile",
    short_name: "NFC Facile",
    description: "Tag, tessere, braccialetti e lettori NFC. Programmazione inclusa.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffd51f",
    icons: [
      {
        src: "/nfc-facile-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
