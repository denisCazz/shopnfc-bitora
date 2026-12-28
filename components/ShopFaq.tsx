"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/volume-pricing";

type Entry = { q: string; a: string; link?: { href: string; label: string } };

/** Solo risposte già vere altrove nello shop (condizioni di stampa, soluzioni, come acquistare). */
const TEXT: Record<Locale, { title: string; entries: Entry[] }> = {
  it: {
    title: "Prima di ordinare",
    entries: [
      { q: "Vedo un'anteprima prima della stampa?", a: "Sì. Dopo l'ordine prepariamo un'anteprima con il fornitore e te la inviamo: la produzione parte solo quando la approvi." },
      { q: "Ogni pezzo può aprire un link diverso?", a: "Sì. Scegli «Già programmate» e dopo l'ordine inviaci un file CSV o Excel con un link per pezzo. Se cambia anche la grafica stampata, per esempio un QR diverso su ogni tessera, chiedici prima un preventivo.", link: { href: "/preventivo", label: "Chiedi un preventivo" } },
      { q: "Quanto costa la spedizione e quando parte?", a: "{shipping} in Italia, gratis da {free} (escluse isole e Calabria). Di solito spediamo entro 7 giorni lavorativi; con stampa e programmazione può servire più tempo. Puoi anche ritirare l'ordine a Carmagnola senza spese.", link: { href: "/come-acquistare", label: "Tutte le tariffe" } },
      { q: "Si paga un abbonamento?", a: "No. Paghi i prodotti una volta sola e il link resta scritto nel chip. I chip NTAG213 si riscrivono con una normale app NFC, se non sono stati bloccati in sola lettura.", link: { href: "/guide/programmare-tag-nfc", label: "Come cambiare il link" } },
      { q: "Con quali telefoni funziona?", a: "Con gli smartphone dotati di NFC. Gli iPhone da XS e XR in poi leggono il tag senza aprire app; sugli Android l'NFC deve essere attivo. Per tutti gli altri conviene stampare anche un QR code.", link: { href: "/guide/telefoni-compatibili-nfc", label: "Modelli compatibili" } },
      { q: "Funziona sul metallo?", a: "Su casse, frigo e banchi in acciaio serve un tag schermato: quelli normali non si leggono.", link: { href: "/categories/tag-schermati", label: "Vedi i tag schermati" } },
    ],
  },
  en: {
    title: "Before you order",
    entries: [
      { q: "Do I see a preview before printing?", a: "Yes. After you order we prepare a preview with our supplier and send it to you: production starts only once you approve it." },
      { q: "Can each piece open a different link?", a: "Yes. Choose pre-programmed chips and send us a CSV or Excel file with one link per piece after ordering. If the printed artwork changes too, such as a different QR on each card, ask us for a quote first.", link: { href: "/preventivo", label: "Request a quote" } },
      { q: "How much is shipping and when does it leave?", a: "{shipping} in Italy, free from {free} (islands and Calabria excluded). We usually ship within 7 working days; printing and programming can take longer. You can also collect your order in Carmagnola at no cost.", link: { href: "/come-acquistare", label: "All rates" } },
      { q: "Is there a subscription?", a: "No. You pay for the products once and the link stays on the chip. NTAG213 chips can be rewritten with a standard NFC app unless they have been locked." },
      { q: "Which phones work?", a: "Smartphones with NFC. iPhones from XS and XR onwards read the tag without opening an app; on Android NFC must be switched on. For everyone else, print a QR code as well." },
      { q: "Does it work on metal?", a: "On tills, fridges and steel counters you need an on-metal tag: standard ones cannot be read.", link: { href: "/categories/tag-schermati", label: "See on-metal tags" } },
    ],
  },
  fr: {
    title: "Avant de commander",
    entries: [
      { q: "Y a-t-il un aperçu avant l'impression ?", a: "Oui. Après la commande, nous préparons un aperçu avec le fournisseur et vous l'envoyons : la production démarre seulement après votre accord." },
      { q: "Chaque pièce peut-elle ouvrir un lien différent ?", a: "Oui. Choisissez les puces déjà programmées et envoyez-nous après la commande un fichier CSV ou Excel avec un lien par pièce. Si le visuel imprimé change aussi, par exemple un QR différent par carte, demandez d'abord un devis.", link: { href: "/preventivo", label: "Demander un devis" } },
      { q: "Combien coûte la livraison et quand part-elle ?", a: "{shipping} en Italie, offerte dès {free} (hors îles et Calabre). Nous expédions en général sous 7 jours ouvrés ; l'impression et la programmation peuvent demander plus de temps. Retrait gratuit possible à Carmagnola.", link: { href: "/come-acquistare", label: "Tous les tarifs" } },
      { q: "Y a-t-il un abonnement ?", a: "Non. Vous payez les produits une seule fois et le lien reste dans la puce. Les puces NTAG213 se réécrivent avec une application NFC courante, sauf si elles ont été verrouillées." },
      { q: "Avec quels téléphones ça marche ?", a: "Avec les smartphones équipés du NFC. Les iPhone à partir des XS et XR lisent le tag sans application ; sur Android, le NFC doit être activé. Pour les autres, imprimez aussi un QR code." },
      { q: "Ça marche sur le métal ?", a: "Sur les caisses, frigos et comptoirs en acier, il faut un tag blindé : les autres ne se lisent pas.", link: { href: "/categories/tag-schermati", label: "Voir les tags blindés" } },
    ],
  },
  es: {
    title: "Antes de pedir",
    entries: [
      { q: "¿Veo una vista previa antes de imprimir?", a: "Sí. Tras el pedido preparamos una vista previa con el proveedor y te la enviamos: la producción empieza solo cuando la apruebas." },
      { q: "¿Cada pieza puede abrir un enlace distinto?", a: "Sí. Elige los chips ya programados y envíanos tras el pedido un archivo CSV o Excel con un enlace por pieza. Si también cambia el diseño impreso, como un QR distinto en cada tarjeta, pídenos antes un presupuesto.", link: { href: "/preventivo", label: "Pedir presupuesto" } },
      { q: "¿Cuánto cuesta el envío y cuándo sale?", a: "{shipping} en Italia, gratis desde {free} (salvo islas y Calabria). Solemos enviar en 7 días laborables; la impresión y la programación pueden necesitar más tiempo. También puedes recogerlo gratis en Carmagnola.", link: { href: "/come-acquistare", label: "Todas las tarifas" } },
      { q: "¿Hay suscripción?", a: "No. Pagas los productos una sola vez y el enlace queda en el chip. Los chips NTAG213 se reescriben con una app NFC normal si no se han bloqueado." },
      { q: "¿Con qué teléfonos funciona?", a: "Con smartphones con NFC. Los iPhone desde XS y XR leen el tag sin abrir apps; en Android el NFC debe estar activado. Para el resto conviene imprimir también un código QR." },
      { q: "¿Funciona sobre metal?", a: "En cajas, neveras y mostradores de acero hace falta un tag apantallado: los normales no se leen.", link: { href: "/categories/tag-schermati", label: "Ver tags apantallados" } },
    ],
  },
};

export default function ShopFaq({
  shippingFrom,
  className = "",
  headingClassName = "text-3xl font-bold tracking-tight md:text-4xl",
}: {
  shippingFrom: number;
  className?: string;
  headingClassName?: string;
}) {
  const { locale, formatPrice } = useLocale();
  const { title, entries } = TEXT[locale];
  const fill = (s: string) =>
    s.replace("{shipping}", formatPrice(shippingFrom)).replace("{free}", formatPrice(FREE_SHIPPING_THRESHOLD));

  return (
    <section aria-labelledby="shop-faq" className={className}>
      <h2 id="shop-faq" className={headingClassName}>{title}</h2>
      <div className="mt-4 divide-y divide-border border-y border-border">
        {entries.map((e) => (
          <details key={e.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {e.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-accent transition-transform group-open:rotate-180" />
            </summary>
            <div className="max-w-[68ch] pb-5 leading-relaxed text-muted">
              <p>{fill(e.a)}</p>
              {e.link && (
                <Link href={e.link.href} className="mt-2 inline-block font-semibold text-accent underline underline-offset-4">
                  {e.link.label}
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
