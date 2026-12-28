import Link from "next/link";
import { parseGuideText } from "@/lib/guides";

/** Testo di una guida con i suoi link interni. */
export default function GuideText({ text }: { text: string }) {
  return parseGuideText(text).map((part, i) =>
    typeof part === "string" ? (
      part
    ) : (
      <Link key={i} href={part.href} className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover">
        {part.label}
      </Link>
    ),
  );
}
