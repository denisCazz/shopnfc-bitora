export const REFERRAL_SOURCES = [
  { id: "google", label: "Ricerca su Google" },
  { id: "maps", label: "Google Maps" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "facebook", label: "Facebook" },
  { id: "passaparola", label: "Passaparola / consiglio di qualcuno" },
  { id: "cliente", label: "Sono già cliente Bitora" },
  { id: "evento", label: "Fiera o evento" },
  { id: "ai", label: "ChatGPT, Claude o altra AI" },
  { id: "altro", label: "Altro" },
] as const;

export type ReferralSourceId = (typeof REFERRAL_SOURCES)[number]["id"];
