"use client";

import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { whatsappUrl } from "@/lib/whatsapp";

const TEXT: Record<Locale, { title: string; body: string; quote: string; wa: string; message: string }> = {
  it: {
    title: "Non trovi quello che ti serve?",
    body: "Formati particolari, grafiche diverse su ogni pezzo, sticker e braccialetti col logo, grandi quantità: descrivi il progetto e ti rispondiamo entro 24 ore lavorative.",
    quote: "Chiedi un preventivo", wa: "Scrivici su WhatsApp", message: "Ciao, ho una richiesta fuori catalogo per NFC Facile.",
  },
  en: {
    title: "Can't find what you need?",
    body: "Special formats, different artwork on each piece, branded stickers and wristbands, large runs: describe your project and we reply within 24 business hours.",
    quote: "Request a quote", wa: "Message us on WhatsApp", message: "Hi, I have a custom request for NFC Facile.",
  },
  fr: {
    title: "Vous ne trouvez pas ce qu'il vous faut ?",
    body: "Formats particuliers, visuels différents par pièce, stickers et bracelets avec logo, grandes quantités : décrivez votre projet et nous répondons sous 24 heures ouvrées.",
    quote: "Demander un devis", wa: "Écrivez-nous sur WhatsApp", message: "Bonjour, j'ai une demande hors catalogue pour NFC Facile.",
  },
  es: {
    title: "¿No encuentras lo que necesitas?",
    body: "Formatos especiales, diseños distintos en cada pieza, stickers y pulseras con logo, grandes cantidades: describe tu proyecto y respondemos en 24 horas laborables.",
    quote: "Pedir presupuesto", wa: "Escríbenos por WhatsApp", message: "Hola, tengo una petición fuera de catálogo para NFC Facile.",
  },
};

/** Chiusura della home per le richieste che il carrello non può gestire. */
export default function CustomRequest() {
  const { locale } = useLocale();
  const text = TEXT[locale];

  return (
    <section className="bg-signal text-ink">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-12 md:px-8 md:py-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{text.title}</h2>
          <p className="mt-2 max-w-[60ch] leading-relaxed">{text.body}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/preventivo"
            data-umami-event="custom_request_quote"
            className="rounded-full bg-ink px-7 py-3.5 font-bold text-white transition-colors hover:bg-slate-800"
          >
            {text.quote}
          </Link>
          <a
            href={whatsappUrl(text.message)}
            target="_blank"
            rel="noopener noreferrer"
            data-umami-event="custom_request_whatsapp"
            className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            {text.wa}
          </a>
        </div>
      </div>
    </section>
  );
}
