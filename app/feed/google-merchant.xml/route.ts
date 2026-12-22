import { NextResponse } from "next/server";
import { generateDynamicMerchantXml } from "@/lib/merchant-feed";

// Generato a richiesta (la build Docker può non avere il database); la cache è negli header.
export const dynamic = "force-dynamic";

export async function GET() {
  const xml = await generateDynamicMerchantXml();
  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
