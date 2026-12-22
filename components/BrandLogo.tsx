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
  const textClass = tone === "light" ? "text-white" : "text-foreground";
  return (
    <span className="flex items-center gap-2.5">
      <Image
        src={SITE.logo}
        alt={SITE.name}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        priority={priority}
        unoptimized
      />
      <span
        className={`${hideTextOnMobile ? "hidden sm:flex" : "flex"} font-display text-xl font-extrabold leading-none tracking-tight ${textClass}`}
      >
        {SITE.name}
      </span>
    </span>
  );
}
