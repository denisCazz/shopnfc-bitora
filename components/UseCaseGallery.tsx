import Image from "next/image";
import Link from "next/link";
import { USE_CASES } from "@/lib/use-cases";

/** Foto d'uso: ogni immagine porta alla pagina che spiega come si fa e cosa serve. */
export default function UseCaseGallery() {
  return (
    <section aria-labelledby="use-gallery" className="mx-auto w-full max-w-[1200px] px-5 pt-14 md:px-8">
      <h2 id="use-gallery" className="text-3xl font-bold tracking-tight md:text-4xl">
        Basta avvicinare il telefono
      </h2>
      <p className="mt-1 text-muted">Guarda come lo usano bar, uffici, eventi e officine, e cosa ti serve per iniziare.</p>
      <ul className="-mx-5 mt-6 flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 scrollbar-none md:mx-0 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-9 md:overflow-visible md:px-0">
        {USE_CASES.map((u) => (
          <li key={u.slug} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
            <Link href={`/soluzioni/${u.slug}`} data-umami-event="use_gallery" data-umami-event-use={u.slug} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-photo">
                <Image src={u.photo.src} alt={u.photo.alt} fill sizes="(max-width: 640px) 78vw, (max-width: 768px) 46vw, 380px" className="object-cover" />
              </span>
              <h3 className="mt-3 text-lg font-bold leading-snug group-hover:underline">{u.label}</h3>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">Immagini illustrative.</p>
    </section>
  );
}
