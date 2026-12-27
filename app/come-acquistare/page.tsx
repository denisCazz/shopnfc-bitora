import { buildPageMetadata } from "@/lib/seo";
import { calculateShippingCost, getShippingConfig, type ShippingZone } from "@/lib/shipping";
import ComeAcquistareClient, { type ZoneRates } from "./ComeAcquistareClient";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  title: "Come acquistare: pagamenti, spedizione e ritiro",
  description:
    "Quantità minime, pagamenti, tariffe di spedizione, ritiro a Carmagnola, tempi di consegna, garanzia e resi di NFC Facile.",
  path: "/come-acquistare",
});

const ZONES: ShippingZone[] = ["italy", "islands_calabria", "europe"];

/** Le tariffe arrivano dalle impostazioni admin: le stesse che il checkout addebita. */
export default async function ComeAcquistarePage() {
  const config = await getShippingConfig();
  const rates: ZoneRates[] = ZONES.map((zone) => {
    const tiers = [...config.zones[zone].tiers].sort((a, b) => a.maxKg - b.maxKg);
    return {
      zone,
      includesIva: config.zones[zone].includesIva,
      tiers: tiers.map((tier, i) => ({
        fromKg: tiers[i - 1]?.maxKg ?? 0,
        maxKg: tier.maxKg,
        price: calculateShippingCost(tier.maxKg, zone, config),
      })),
    };
  });

  return <ComeAcquistareClient rates={rates} />;
}
