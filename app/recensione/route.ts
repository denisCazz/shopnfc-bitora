import { NextResponse } from "next/server";
import { SITE } from "@/lib/site";

/** Link stabile stampato nei preventivi: porta alla pagina recensioni Google di Bitora.
 *  Per cambiare destinazione basta impostare NEXT_PUBLIC_GOOGLE_REVIEW_URL. */
export function GET() {
  return NextResponse.redirect(SITE.reviewUrl, 302);
}
