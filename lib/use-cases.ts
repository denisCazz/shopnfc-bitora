/**
 * Pagine "per uso" (/soluzioni/[slug]): intercettano chi cerca il risultato
 * ("tag nfc recensioni google") e non il chip. Solo affermazioni vere del catalogo.
 */
export interface UseCase {
  slug: string;
  /** Etichetta breve per footer e link interni. */
  label: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  /** Foto illustrativa dell'uso (generata, senza marchi). */
  photo: { src: string; alt: string };
  /** Prodotti consigliati, dal più adatto. Il primo è quello in evidenza. */
  productSlugs: string[];
  whyFirst: string;
  steps: { title: string; body: string }[];
  tips: string[];
  faq: { question: string; answer: string }[];
}

const PHONES_FAQ = {
  question: "Con quali telefoni funziona?",
  answer:
    "Con gli smartphone dotati di NFC. Gli iPhone da XS e XR in poi leggono il tag senza aprire app; sugli Android l'NFC deve essere attivo nelle impostazioni. Per chi non ha l'NFC conviene affiancare un QR code.",
};

export const USE_CASES: UseCase[] = [
  {
    slug: "recensioni-google-nfc",
    photo: { src: "/uses/recensioni-google-nfc.webp", alt: "Cliente avvicina il telefono a un tag NFC bianco sul banco di un bar" },
    label: "Tag NFC per recensioni Google",
    metaTitle: "Tag NFC per recensioni Google: adesivi e card programmati",
    metaDescription:
      "Tag NFC già programmati con il link alle recensioni Google della tua attività. Il cliente avvicina il telefono e scrive. Da 10 pezzi, nessun abbonamento.",
    h1: "Tag NFC per raccogliere recensioni Google",
    intro:
      "Il cliente soddisfatto si dimentica di recensirti perché deve cercarti, aprire la scheda e trovare il pulsante. Con un tag NFC alla cassa o sul tavolo avvicina il telefono e si trova già sulla pagina per scrivere. Ci mandi il link della tua attività e noi programmiamo i tag: tu li attacchi e basta.",
    productSlugs: ["tag-nfc-ntag213-38mm", "tag-nfc-ntag213-22mm-bianchi", "tessere-nfc-pvc-ntag213", "tag-schermati-ntag213-22mm"],
    whyFirst: "Il formato da 38 mm si legge più facilmente dei piccoli: ideale su banco e tavoli.",
    steps: [
      { title: "Copia il link recensioni", body: "Dal tuo Profilo dell'attività su Google scegli «Chiedi recensioni» e copia il link." },
      { title: "Incollalo nell'ordine", body: "Nella scheda prodotto scegli «Già programmati» e incolla il link. La programmazione è inclusa." },
      { title: "Attacca e inizia", body: "Cassa, tavoli, vetrina, biglietto nel pacco: dove il cliente è già contento." },
    ],
    tips: [
      "Su metallo (cassa, frigo, banco in acciaio) serve un tag schermato: quelli normali non si leggono.",
      "Scrivi accanto al tag cosa succede, ad esempio «Avvicina il telefono e lascia una recensione».",
      "Chiedi la recensione a tutti e non offrire sconti in cambio: le regole di Google lo vietano.",
    ],
    faq: [
      { question: "Si paga un abbonamento?", answer: "No. Paghi i tag una volta sola: il link è scritto nel chip." },
      { question: "Posso cambiare il link in futuro?", answer: "Sì, i chip NTAG213 sono riscrivibili con una normale app NFC, se non sono stati bloccati in sola lettura." },
      PHONES_FAQ,
    ],
  },
  {
    slug: "biglietti-da-visita-nfc",
    photo: { src: "/uses/biglietti-da-visita-nfc.webp", alt: "Tessera NFC in bambù avvicinata a un telefono in fiera" },
    label: "Biglietti da visita NFC",
    metaTitle: "Biglietti da visita NFC personalizzati con logo",
    metaDescription:
      "Biglietti da visita NFC in PVC, PVC bio e bambù, stampati col tuo logo e già programmati. Un tocco e i tuoi contatti si aprono sul telefono. Da 10 pezzi.",
    h1: "Biglietti da visita NFC col tuo logo",
    intro:
      "Una tessera sola al posto di centinaia di biglietti di carta. La avvicini al telefono del cliente e si apre la tua pagina contatti, il profilo LinkedIn o il sito. La stampiamo con la tua grafica, la programmiamo e te la spediamo pronta.",
    productSlugs: ["tessere-nfc-pvc-ntag213", "tessere-nfc-bambu-ntag213", "tessere-nfc-pvc-bio", "tessere-nfc-pvc-ntag216"],
    whyFirst: "PVC formato carta di credito con chip NTAG213: basta per un link e costa meno.",
    steps: [
      { title: "Scegli tessera e stampa", body: "Nero, colori su un lato o fronte e retro. Vedi subito il prezzo al pezzo." },
      { title: "Indica cosa deve aprire", body: "Un link uguale per tutte, oppure un elenco con un link diverso per ogni persona." },
      { title: "Approva l'anteprima", body: "Ricevi la preview di stampa: la produzione parte solo dopo il tuo ok." },
    ],
    tips: [
      "Meglio un link a una pagina contatti che i dati scritti nel chip: se cambi numero aggiorni la pagina, non la tessera.",
      "Se vuoi salvare una vCard completa direttamente nel chip scegli NTAG216, che ha 888 byte.",
      "Aggiungi un QR code sul retro per chi non ha l'NFC.",
    ],
    faq: [
      { question: "Posso ordinare tessere diverse per ogni collega?", answer: "Sì. Dopo l'ordine puoi inviarci un file CSV o Excel con nomi e link da programmare. Per grafiche diverse su ogni tessera chiedici prima un preventivo." },
      { question: "Qual è il minimo?", answer: "10 pezzi per modello. Per provare i diversi chip prima di un ordine grande c'è il kit card NFC, acquistabile singolarmente." },
      PHONES_FAQ,
    ],
  },
  {
    slug: "menu-digitale-nfc",
    photo: { src: "/uses/menu-digitale-nfc.webp", alt: "Telefono avvicinato a un tag NFC sul tavolo di un ristorante" },
    label: "Menu digitale NFC per ristoranti",
    metaTitle: "Menu digitale NFC per ristoranti, bar e hotel",
    metaDescription:
      "Tag NFC da tavolo già programmati con il link del tuo menu. Il cliente avvicina il telefono e il menu si apre. Resistenti a pioggia e spruzzi, da 10 pezzi.",
    h1: "Tag NFC per il menu digitale al tavolo",
    intro:
      "Un tag per tavolo e il menu si apre avvicinando il telefono, senza inquadrare niente. Funziona con il menu che hai già: un PDF online, una pagina del sito o la tua app di ordinazione. Ci dai il link e noi programmiamo tutti i tag.",
    productSlugs: ["tag-nfc-ntag213-38mm", "tag-nfc-ntag213-22mm-bianchi", "tag-schermati-ntag213-22mm", "tag-schermati-ip68-30mm"],
    whyFirst: "Adesivo da 38 mm, resiste a pioggia e spruzzi: va bene anche per i tavoli esterni.",
    steps: [
      { title: "Conta i tavoli", body: "Prendine qualcuno in più per banco e ricambi. Da 50 pezzi il prezzo scende." },
      { title: "Dacci il link del menu", body: "Uno per tutti o uno diverso per tavolo, se il tuo gestionale lo prevede." },
      { title: "Attacca i tag", body: "Sul tavolo, sul portamenu o sul segnaposto." },
    ],
    tips: [
      "Tavoli in metallo: scegli i tag schermati, gli altri non si leggono.",
      "Usa un indirizzo che non cambia mai e aggiorna il menu dietro quel link: non dovrai riprogrammare nulla.",
      "Tieni qualche menu cartaceo per chi lo preferisce.",
    ],
    faq: [
      { question: "Fornite anche il menu digitale?", answer: "Questo prodotto è il tag programmato: il menu deve già essere online, anche come semplice PDF. Se ti serve una mano scrivici." },
      { question: "Se cambio menu devo ricomprare i tag?", answer: "No. Se il link resta lo stesso non devi toccare nulla; altrimenti i chip si possono riscrivere, salvo blocco in sola lettura." },
      PHONES_FAQ,
    ],
  },
  {
    slug: "braccialetti-nfc-eventi",
    photo: { src: "/uses/braccialetti-nfc-eventi.webp", alt: "Lettura di un braccialetto NFC blu al check-in di un evento" },
    label: "Braccialetti NFC per eventi",
    metaTitle: "Braccialetti NFC per eventi, festival e resort",
    metaDescription:
      "Braccialetti NFC monouso, in silicone, tessuto e velcro per ingressi e check-in. Chip NTAG programmabili, sconti fino al 20% da 500 pezzi.",
    h1: "Braccialetti NFC per eventi e strutture",
    intro:
      "Ingressi più veloci, meno code e un identificativo che l'ospite non perde. Scegli il monouso per la singola data, tessuto per i festival di più giorni, silicone per piscine, palestre e resort che li riutilizzano.",
    productSlugs: ["braccialetti-monouso-slim-ntag21x", "braccialetti-nfc-tessili-ntag213", "braccialetti-nfc-silicone-ntag213", "bracciali-nfc-velcro-ntag213", "kit-braccialetti-nfc"],
    whyFirst: "Il più economico per grandi numeri: lo indossano, lo leggi, si butta.",
    steps: [
      { title: "Prova con il kit", body: "Il kit braccialetti si compra singolo: verifichi vestibilità e lettura prima dell'ordine grande." },
      { title: "Scegli la quantità", body: "Più pezzi, meno paghi: -5% da 50, -10% da 100, -15% da 250, -20% da 500." },
      { title: "Inviaci i codici", body: "Link o numerazione da un file CSV o Excel: li programmiamo noi." },
    ],
    tips: [
      "Ordina con anticipo: le spedizioni partono di solito entro 7 giorni lavorativi, la stampa richiede più tempo.",
      "Calcola un margine di scorta per staff, ospiti e sostituzioni.",
      "Verifica prima con il fornitore del tuo gestionale quale chip legge.",
    ],
    faq: [
      { question: "Funzionano per i pagamenti cashless?", answer: "Il braccialetto è il supporto: per i pagamenti serve una piattaforma cashless. Chiedi al tuo fornitore quale chip richiede e verifichiamo insieme il modello giusto." },
      { question: "Si possono personalizzare col logo?", answer: "Sì, su lotti aziendali. Chiedici un preventivo con quantità e data dell'evento." },
      { question: "Resistono all'acqua?", answer: "Il silicone è la scelta giusta per piscine e uso ripetuto. I monouso sono pensati per la singola occasione." },
    ],
  },
  {
    slug: "controllo-accessi-nfc",
    photo: { src: "/uses/controllo-accessi-nfc.webp", alt: "Tessera NFC appoggiata su un lettore da banco in reception" },
    label: "Controllo accessi NFC",
    metaTitle: "Controllo accessi NFC: kit, badge e lettori",
    metaDescription:
      "Kit controllo accessi NFC con lettore e 10 card, badge MIFARE e DESFire, lettori USB acquistabili singolarmente. Per uffici, palestre e B&B.",
    h1: "Controllo accessi NFC per uffici, palestre e B&B",
    intro:
      "Parti da zero con il kit pronto, oppure ordina i badge compatibili con l'impianto che hai già. I lettori USB si comprano anche singolarmente.",
    productSlugs: ["kit-controllo-accessi-nfc", "tessere-nfc-pvc-mifare-classic-1k", "tessere-nfc-pvc-desfire-ev3", "lettore-nfc-usb-acr122u", "lettore-uid-justid-usb"],
    whyFirst: "Lettore, 10 card e guida di avvio, con configurazione assistita da noi.",
    steps: [
      { title: "Impianto nuovo o esistente?", body: "Per partire da zero scegli il kit. Se hai già un impianto ti servono solo i badge." },
      { title: "Controlla il chip", body: "Leggi la sigla sul badge attuale o chiedila all'installatore: MIFARE Classic, DESFire o altro." },
      { title: "Ordina i badge", body: "Bianchi o stampati col logo, con sconto quantità da 50 pezzi." },
    ],
    tips: [
      "Per un impianto nuovo preferisci DESFire EV3: la cifratura del MIFARE Classic è superata.",
      "Fai provare un badge all'installatore prima di ordinare per tutta l'azienda.",
      "Tieni una scorta di badge per nuovi assunti e smarrimenti.",
    ],
    faq: [
      { question: "I badge funzionano con il mio lettore?", answer: "Dipende dal chip e da come è configurato l'impianto. Scrivici marca e modello del lettore e lo verifichiamo prima dell'ordine." },
      { question: "Posso comprare un solo lettore?", answer: "Sì, i lettori USB si acquistano anche singolarmente." },
      { question: "Cosa contiene il kit?", answer: "Lettore, 10 card e guida di avvio per piccole imprese, con configurazione assistita." },
    ],
  },
  {
    slug: "tag-nfc-manutenzione",
    photo: { src: "/uses/tag-nfc-manutenzione.webp", alt: "Tecnico avvicina il telefono a un tag NFC fissato su un macchinario" },
    label: "Tag NFC per manutenzione e inventario",
    metaTitle: "Tag NFC per manutenzione, macchinari e inventario",
    metaDescription:
      "Tag NFC industriali IP68 e schermati per metallo: identifica macchinari, attrezzi e asset e apri scheda e manuale con un tocco. Da 10 pezzi.",
    h1: "Tag NFC per manutenzione e inventario",
    intro:
      "Il tecnico avvicina il telefono alla macchina e apre scheda, manuale o modulo di intervento. Niente etichette illeggibili né codici da digitare. I tag industriali reggono acqua e polvere, quelli schermati si leggono anche sul metallo.",
    productSlugs: ["tag-industriali-ip68-ntag213", "tag-schermati-ip68-30mm", "tag-nfc-abs-forati-ip66", "tag-schermati-ntag213-22mm"],
    whyFirst: "Protezione IP68: adatto a esterni, umidità e lavaggi.",
    steps: [
      { title: "Guarda la superficie", body: "Metallo: tag schermato. Plastica, legno o muro: va bene un industriale normale." },
      { title: "Scegli il fissaggio", body: "Adesivo dove la superficie è liscia, forato con rivetto o fascetta dove ci sono vibrazioni." },
      { title: "Collega i dati", body: "Un link diverso per ogni macchina: mandaci l'elenco e programmiamo noi." },
    ],
    tips: [
      "Prova un tag nel punto reale prima di fissarli tutti.",
      "Stampa anche un codice leggibile accanto al tag, utile se il telefono è scarico.",
      "Basta un foglio condiviso per iniziare: un link per ogni macchina.",
    ],
    faq: [
      { question: "Funzionano sul metallo?", answer: "Solo i tag schermati. I tag normali, appoggiati al metallo, non vengono letti." },
      { question: "Serve un software dedicato?", answer: "No. Il tag può aprire qualsiasi link: un documento condiviso, un modulo online o il gestionale che usi già." },
      PHONES_FAQ,
    ],
  },
];

/** Prima pagina d'uso in cui il prodotto è consigliato. */
export function getUseCaseForProduct(productSlug: string): UseCase | null {
  return (
    USE_CASES.find((u) => u.productSlugs[0] === productSlug) ??
    USE_CASES.find((u) => u.productSlugs.includes(productSlug)) ??
    null
  );
}

export function getUseCase(slug: string): UseCase | null {
  return USE_CASES.find((u) => u.slug === slug) ?? null;
}
