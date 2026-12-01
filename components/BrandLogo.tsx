import Image from "next/image";
import { SITE } from "@/lib/site";

type Props = {
  /** "light" per sfondi scuri (footer), "default" per l'header */
  tone?: "default" | "light";
  size?: number;
  hideTextOnMobile?: boolean;
  priority?: boolean;
};

export default function BrandLogo({ tone = "default", size = 40, hideTextOnMobile = false, priority = false }: Props) {
  const nfcClass = tone === "light" ? "text-white" : "text-foreground";
  const facileClass = tone === "light" ? "text-sky-300" : "text-accent";
  return (
    <span className="flex items-center gap-2.5">
      <Image
        src={SITE.logo}
        alt={SITE.name}
        width={size}
        height={size}
        className="rounded-xl"
        style={{ width: size, height: size }}
        priority={priority}
      />
      <span
        className={`${hideTextOnMobile ? "hidden sm:flex" : "flex"} items-baseline gap-1 tracking-tight text-[17px] leading-none`}
      >
        <span className={`font-extrabold ${nfcClass}`}>NFC</span>
        <span className={`font-semibold ${facileClass}`}>Facile</span>
      </span>
    </span>
  );
}
