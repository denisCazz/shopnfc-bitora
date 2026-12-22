import { Cpu, FileText, Headphones, Lock, ShieldCheck } from "lucide-react";
import { SITE } from "@/lib/site";
import { whatsappUrl } from "@/lib/whatsapp";

/** Rassicurazioni sotto il pulsante d'acquisto: solo fatti veri dello shop. */
export default function BuyBoxTrust({
  warrantyText,
  programmable = true,
}: {
  warrantyText: string;
  programmable?: boolean;
}) {
  const items = [
    { icon: Lock, text: "Pagamento sicuro con Stripe, Apple Pay, Google Pay o bonifico" },
    ...(programmable ? [{ icon: Cpu, text: "Programmazione dei chip inclusa nel prezzo" }] : []),
    { icon: FileText, text: "Fattura con P.IVA per aziende e professionisti" },
    { icon: ShieldCheck, text: warrantyText },
  ];
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface/70 p-4">
      <ul className="space-y-2">
        {items.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5 text-sm text-muted">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t border-border/70 pt-3 text-sm">
        <Headphones className="h-4 w-4 shrink-0 text-accent" />
        <span className="text-muted">Dubbi?</span>
        <a href={`tel:${SITE.phoneTel}`} className="font-semibold text-accent hover:underline">
          {SITE.phone}
        </a>
        <span className="text-muted">·</span>
        <a
          href={whatsappUrl("Ciao, ho una domanda su un prodotto NFC Facile")}
          target="_blank"
          rel="noopener noreferrer"
          data-umami-event="whatsapp_product"
          className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
}
