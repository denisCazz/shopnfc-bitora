import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { productImageMime, productImagePath } from "@/lib/product-images";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ productId: string; file: string }> }
) {
  const { productId, file } = await params;
  const filePath = productImagePath(Number(productId), file);
  if (!filePath) return new NextResponse("Not found", { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await readFile(filePath);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": productImageMime(file),
      // Ogni caricamento ha un nome nuovo: il contenuto di un URL non cambia mai.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
