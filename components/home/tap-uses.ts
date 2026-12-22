import type { Locale } from "@/lib/i18n";

type Text = Record<Locale, string>;

export type TapUse = {
  id: string;
  /** Prodotto consigliato per questo uso. */
  slug: string;
  /** Pagina che spiega l'uso. */
  guide: string;
  title: Text;
  text: Text;
  /** Schermata di esempio che si apre sul telefono. */
  screen: { heading: Text; detail: Text; action: Text; kind: "stars" | "contact" | "done" | "brand" | "asset" };
};

export const TAP_USES: TapUse[] = [
  {
    id: "recensioni",
    slug: "tag-nfc-ntag213-38mm",
    guide: "/soluzioni/recensioni-google-nfc",
    title: { it: "Recensioni e menu", en: "Reviews and menus", fr: "Avis et menus", es: "Reseñas y menús" },
    text: {
      it: "Il cliente tocca il tag sul tavolo e lascia una recensione o apre il menu.",
      en: "Customers tap the tag on the table to leave a review or open the menu.",
      fr: "Le client touche le tag sur la table pour laisser un avis ou ouvrir le menu.",
      es: "El cliente toca el tag de la mesa y deja una reseña o abre el menú.",
    },
    screen: {
      kind: "stars",
      heading: { it: "Com'è andata?", en: "How was it?", fr: "Ça vous a plu ?", es: "¿Qué tal ha ido?" },
      detail: { it: "Il tuo locale", en: "Your venue", fr: "Votre établissement", es: "Tu local" },
      action: { it: "Scrivi una recensione", en: "Write a review", fr: "Écrire un avis", es: "Escribir una reseña" },
    },
  },
  {
    id: "biglietto",
    slug: "tessere-nfc-pvc-ntag213",
    guide: "/soluzioni/biglietti-da-visita-nfc",
    title: { it: "Biglietto da visita", en: "Business card", fr: "Carte de visite", es: "Tarjeta de visita" },
    text: {
      it: "Una tessera col tuo logo che apre contatti, sito e social.",
      en: "A card with your logo that opens your contacts, website and socials.",
      fr: "Une carte avec votre logo qui ouvre contacts, site et réseaux.",
      es: "Una tarjeta con tu logo que abre contactos, web y redes.",
    },
    screen: {
      kind: "contact",
      heading: { it: "Il tuo nome", en: "Your name", fr: "Votre nom", es: "Tu nombre" },
      detail: { it: "Ruolo e azienda", en: "Role and company", fr: "Poste et entreprise", es: "Cargo y empresa" },
      action: { it: "Salva contatto", en: "Save contact", fr: "Enregistrer", es: "Guardar contacto" },
    },
  },
  {
    id: "eventi",
    slug: "braccialetti-monouso-slim-ntag21x",
    guide: "/soluzioni/braccialetti-nfc-eventi",
    title: { it: "Eventi", en: "Events", fr: "Événements", es: "Eventos" },
    text: {
      it: "Braccialetti per ingressi e check-in: lo staff li legge con un tocco.",
      en: "Wristbands for entry and check-in: staff read them with one tap.",
      fr: "Bracelets pour entrées et check-in : le personnel les lit d'un geste.",
      es: "Pulseras para accesos y check-in: el personal las lee con un toque.",
    },
    screen: {
      kind: "done",
      heading: { it: "Ingresso valido", en: "Valid entry", fr: "Entrée valide", es: "Entrada válida" },
      detail: { it: "Braccialetto riconosciuto", en: "Wristband recognised", fr: "Bracelet reconnu", es: "Pulsera reconocida" },
      action: { it: "Leggi il prossimo", en: "Read next", fr: "Lire le suivant", es: "Leer siguiente" },
    },
  },
  {
    id: "gadget",
    slug: "portachiavi-nfc-ntag213",
    guide: "/tag-nfc-personalizzati",
    title: { it: "Gadget col logo", en: "Branded gifts", fr: "Objets à votre logo", es: "Regalos con logo" },
    text: {
      it: "Portachiavi da regalare: a ogni tocco si apre la pagina che vuoi.",
      en: "Key fobs to give away: every tap opens the page you choose.",
      fr: "Des porte-clés à offrir : chaque contact ouvre la page de votre choix.",
      es: "Llaveros para regalar: cada toque abre la página que elijas.",
    },
    screen: {
      kind: "brand",
      heading: { it: "Il tuo sito", en: "Your website", fr: "Votre site", es: "Tu web" },
      detail: { it: "La pagina che scegli tu", en: "The page you choose", fr: "La page de votre choix", es: "La página que elijas" },
      action: { it: "Scopri l'offerta", en: "See the offer", fr: "Voir l'offre", es: "Ver la oferta" },
    },
  },
  {
    id: "manutenzione",
    slug: "tag-industriali-ip68-ntag213",
    guide: "/soluzioni/tag-nfc-manutenzione",
    title: { it: "Manutenzione", en: "Maintenance", fr: "Maintenance", es: "Mantenimiento" },
    text: {
      it: "Tag resistenti su macchine e attrezzi: tocchi e apri la scheda giusta.",
      en: "Rugged tags on machines and tools: tap to open the right record.",
      fr: "Tags résistants sur machines et outils : un contact ouvre la bonne fiche.",
      es: "Tags resistentes en máquinas y equipos: tocas y abres su ficha.",
    },
    screen: {
      kind: "asset",
      heading: { it: "Compressore 3", en: "Compressor 3", fr: "Compresseur 3", es: "Compresor 3" },
      detail: { it: "Scheda macchina", en: "Machine record", fr: "Fiche machine", es: "Ficha de máquina" },
      action: { it: "Segnala un guasto", en: "Report a fault", fr: "Signaler une panne", es: "Avisar de una avería" },
    },
  },
  {
    id: "accessi",
    slug: "kit-controllo-accessi-nfc",
    guide: "/soluzioni/controllo-accessi-nfc",
    title: { it: "Controllo accessi", en: "Access control", fr: "Contrôle d'accès", es: "Control de accesos" },
    text: {
      it: "Kit con lettore, tessere e braccialetti per iniziare a provare.",
      en: "A kit with reader, cards and wristbands to get started.",
      fr: "Un kit avec lecteur, cartes et bracelets pour commencer.",
      es: "Un kit con lector, tarjetas y pulseras para empezar.",
    },
    screen: {
      kind: "done",
      heading: { it: "Badge letto", en: "Badge read", fr: "Badge lu", es: "Tarjeta leída" },
      detail: { it: "Codice riconosciuto", en: "Code recognised", fr: "Code reconnu", es: "Código reconocido" },
      action: { it: "Leggi il prossimo", en: "Read next", fr: "Lire le suivant", es: "Leer siguiente" },
    },
  },
];

export const TAP_LABELS: Record<Locale, { question: string; from: string; piece: string; see: string; how: string; example: string }> = {
  it: { question: "Cosa deve succedere al tocco?", from: "da", piece: "al pezzo", see: "Vedi il prodotto", how: "Come funziona", example: "Schermata di esempio: il contenuto lo scegli tu." },
  en: { question: "What should happen on tap?", from: "from", piece: "each", see: "View product", how: "How it works", example: "Example screen: you choose the content." },
  fr: { question: "Que doit-il se passer au contact ?", from: "dès", piece: "pièce", see: "Voir le produit", how: "Comment ça marche", example: "Écran d'exemple : vous choisissez le contenu." },
  es: { question: "¿Qué debe pasar al tocar?", from: "desde", piece: "por unidad", see: "Ver el producto", how: "Cómo funciona", example: "Pantalla de ejemplo: tú eliges el contenido." },
};
