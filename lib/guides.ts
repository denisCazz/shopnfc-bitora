/**
 * Guide (/guide/[slug]): rispondono alle domande che i clienti fanno prima di ordinare.
 * Ogni dato tecnico viene dal catalogo o da una delle fonti elencate nella guida.
 * Nei testi sono ammessi i link interni in forma [testo](/percorso).
 */
export type GuideFigure = "memoria-chip" | "tag-su-metallo" | "punto-lettura";

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "table"; caption: string; head: string[]; rows: string[][] }
  | { type: "figure"; figure: GuideFigure; caption: string };

export interface GuideSection {
  id: string;
  title: string;
  blocks: GuideBlock[];
}

export interface Guide {
  slug: string;
  /** Etichetta breve per i link interni. */
  label: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** Risposta completa in poche righe: deve reggere da sola, anche citata altrove. */
  answer: string;
  sections: GuideSection[];
  faq: { question: string; answer: string }[];
  productsTitle: string;
  productsSubtitle: string;
  productSlugs: string[];
  /** Pagine da cui la guida viene richiamata. */
  useCases: string[];
  categories: string[];
  sources: { label: string; url: string }[];
  image: string;
  /** Date vere, AAAA-MM-GG: finiscono in pagina, nei dati strutturati e nella sitemap. */
  publishedAt: string;
  updatedAt: string;
}

const SOURCE = {
  appleBackground: {
    label: "Apple, lettura automatica dei tag su iPhone (in inglese)",
    url: "https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading",
  },
  appleModels: {
    label: "Apple, modelli di iPhone con il lettore di tag NFC (in inglese)",
    url: "https://support.apple.com/en-euro/guide/iphone/aside/asd-nfc-reader/15.0/ios",
  },
  android: {
    label: "Android, come il telefono riconosce i tag NFC (in inglese)",
    url: "https://developer.android.com/develop/connectivity/nfc/nfc",
  },
  androidClassic: {
    label: "Android, supporto facoltativo a MIFARE Classic (in inglese)",
    url: "https://developer.android.com/reference/android/nfc/tech/MifareClassic",
  },
  ntag21x: {
    label: "NXP, scheda tecnica NTAG213, NTAG215 e NTAG216 (in inglese)",
    url: "https://www.nxp.com/docs/en/data-sheet/NTAG213_215_216.pdf",
  },
} as const;

const FIRST_PUBLISHED = "2026-12-28";

export const GUIDES: Guide[] = [
  {
    slug: "quale-chip-nfc-scegliere",
    label: "Quale chip NFC scegliere",
    metaTitle: "Quale chip NFC scegliere: NTAG213 o NTAG216?",
    metaDescription:
      "NTAG213 per aprire un link, NTAG216 per i testi lunghi, MIFARE e DESFire solo per gli accessi. Tabella con memoria, usi e telefoni che li leggono.",
    h1: "Quale chip NFC scegliere",
    answer:
      "Per aprire un link basta un NTAG213: contiene un indirizzo di circa 130 caratteri e lo leggono sia iPhone sia Android. Prendi un NTAG216 se vuoi scrivere nel chip testi lunghi. MIFARE e DESFire servono ai badge: lì decide il lettore del tuo impianto.",
    sections: [
      {
        id: "confronto",
        title: "I chip a confronto",
        blocks: [
          {
            type: "table",
            caption: "Memoria, uso e lettura da telefono dei chip in catalogo",
            head: ["Chip", "Memoria", "Quando sceglierlo", "Lettura da telefono"],
            rows: [
              ["[NTAG213](/chip/ntag213)", "144 byte", "Aprire un link: sito, menu, recensioni, pagina contatti", "Sì"],
              ["[NTAG216](/chip/ntag216)", "888 byte", "Scrivere nel chip testi lunghi o una scheda contatto completa", "Sì"],
              ["[NTAG210μ](/chip/ntag210u)", "48 byte", "Link molto corti su grandi quantità, per esempio monouso", "Sì"],
              ["[NTAG424 DNA](/chip/ntag424-dna)", "416 byte", "Dimostrare che un prodotto è originale", "Sì"],
              ["[MIFARE Classic 1k](/chip/mifare-classic-1k)", "1 kB", "Badge per un impianto che lo usa già", "No su iPhone, non su tutti gli Android"],
              ["[DESFire EV3](/chip/mifare-desfire-ev3)", "2–8 kB", "Badge per un impianto di accessi nuovo", "Con l'app dell'impianto, se la prevede"],
            ],
          },
        ],
      },
      {
        id: "memoria",
        title: "Quanta memoria ti serve davvero",
        blocks: [
          { type: "figure", figure: "memoria-chip", caption: "Le barre sono in scala. Un link da 40 caratteri, per esempio quello alle recensioni, entra in tutti e tre." },
          {
            type: "p",
            text: "Nel chip di solito non ci sono il menu, le foto o il catalogo: c'è solo l'indirizzo della pagina che si apre. Per questo 144 byte bastano quasi sempre, e pagare un chip più grande non cambia nulla per chi avvicina il telefono.",
          },
          {
            type: "p",
            text: "Più memoria non vuol dire nemmeno lettura da più lontano. Quella dipende soprattutto dall'antenna, quindi dalla misura del tag: a parità di chip, un adesivo da 38 mm si legge più comodamente di uno da 22 mm.",
          },
        ],
      },
      {
        id: "scheda-contatto",
        title: "Contatti: nel chip o in una pagina?",
        blocks: [
          {
            type: "p",
            text: "Si può scrivere nel chip una scheda contatto (vCard), ma per un biglietto da visita conviene un link. Apple prevede la lettura automatica per siti, telefono, email, SMS e mappe, non per le vCard: su iPhone la scheda potrebbe non aprirsi.",
          },
          {
            type: "p",
            text: "Un link a una pagina contatti si apre su tutti i telefoni compatibili, sta in un NTAG213 e lo aggiorni quando cambi numero, senza rifare le tessere. Trovi un esempio nei [biglietti da visita NFC](/soluzioni/biglietti-da-visita-nfc).",
          },
        ],
      },
      {
        id: "badge",
        title: "Badge: decide il lettore",
        blocks: [
          {
            type: "list",
            items: [
              "Hai già un impianto: serve lo stesso chip dei badge attuali. Cerca la sigla sul badge o nel manuale del lettore, oppure chiedi all'installatore.",
              "Parti da zero: preferisci DESFire EV3, che usa la cifratura AES. Quella di MIFARE Classic è superata.",
              "Vuoi aprire un link col telefono: non usare MIFARE Classic. Gli iPhone non lo leggono e su Android il supporto è facoltativo.",
            ],
          },
          { type: "p", text: "Per partire c'è il [kit di controllo accessi](/soluzioni/controllo-accessi-nfc) con lettore e 10 card." },
        ],
      },
      {
        id: "originalita",
        title: "Quando serve un NTAG424 DNA",
        blocks: [
          {
            type: "p",
            text: "Un link normale si può copiare su un altro tag. L'NTAG424 DNA aggiunge a ogni lettura un codice diverso, che permette di riconoscere un prodotto originale da una copia. Serve però un servizio online che controlli quel codice: senza, è una protezione che nessuno verifica.",
          },
        ],
      },
    ],
    faq: [
      {
        question: "Che differenza c'è tra NTAG213 e NTAG215?",
        answer: "La memoria: 144 byte contro 504. Per aprire un link non cambia nulla. In catalogo abbiamo NTAG213 e, per chi ha bisogno di più spazio, NTAG216 con 888 byte.",
      },
      {
        question: "Posso provare più chip prima di un ordine grande?",
        answer: "Sì. Il kit card NFC si compra singolo e contiene tessere con chip diversi, così le provi con i tuoi telefoni e con il tuo lettore.",
      },
      {
        question: "Non so che chip ha il mio badge: come faccio?",
        answer: "Scrivici marca e modello del lettore, o mandaci una foto del badge: verifichiamo insieme prima dell'ordine.",
      },
    ],
    productsTitle: "Da dove cominciare",
    productsSubtitle: "Prezzi IVA inclusa, programmazione dei chip compresa.",
    productSlugs: ["tag-nfc-ntag213-38mm", "tessere-nfc-pvc-ntag213", "tag-nfc-ntag216-25mm", "kit-card-nfc"],
    useCases: ["biglietti-da-visita-nfc", "controllo-accessi-nfc", "braccialetti-nfc-eventi"],
    categories: ["sticker-nfc", "tessere-nfc", "braccialetti-nfc", "lettori-nfc"],
    sources: [SOURCE.ntag21x, SOURCE.appleBackground, SOURCE.androidClassic],
    image: "/uses/controllo-accessi-nfc.webp",
    publishedAt: FIRST_PUBLISHED,
    updatedAt: FIRST_PUBLISHED,
  },
  {
    slug: "tag-nfc-su-metallo",
    label: "Tag NFC sul metallo",
    metaTitle: "Tag NFC su metallo: perché non si leggono",
    metaDescription:
      "Un tag NFC normale attaccato al metallo non si legge: serve un tag schermato. Come funziona, quali superfici ingannano e come provare in un minuto.",
    h1: "Tag NFC sul metallo: perché non si legge e cosa serve",
    answer:
      "Un tag NFC normale attaccato al metallo non si legge, perché il metallo disturba la sua antenna. Su casse, frigo, quadri elettrici e macchinari usa un tag schermato, che ha uno strato di ferrite sul retro. Il telefono lo legge dal davanti, come sempre.",
    sections: [
      {
        id: "perche",
        title: "Perché il metallo blocca la lettura",
        blocks: [
          {
            type: "p",
            text: "Il tag non ha batteria: è il telefono ad alimentarlo con un campo magnetico. Se dietro c'è una lastra di metallo, il campo vi crea delle correnti che lo contrastano, e al chip non arriva abbastanza energia per rispondere.",
          },
          { type: "figure", figure: "tag-su-metallo", caption: "Il tag visto di lato. La ferrite tiene il campo lontano dal metallo." },
          {
            type: "p",
            text: "Nel tag schermato lo strato di ferrite sta tra l'antenna e il metallo: guida il campo dentro di sé e lo tiene lontano dalla lastra. Il chip è lo stesso, quindi link e programmazione non cambiano.",
          },
        ],
      },
      {
        id: "superfici",
        title: "Superfici che ingannano",
        blocks: [
          {
            type: "list",
            items: [
              "Alluminio e molti acciai inox: la calamita non si attacca, ma il tag normale non si legge lo stesso.",
              "Metallo verniciato o plastificato: la vernice è troppo sottile per fare da distanza.",
              "Piani in legno o laminato con una lastra sotto: conta quello che c'è dietro, non quello che vedi.",
              "Lattine, buste e cartoncini metallizzati: anche uno strato sottile può bloccare la lettura.",
            ],
          },
        ],
      },
      {
        id: "prova",
        title: "Come provare in un minuto",
        blocks: [
          {
            type: "steps",
            items: [
              "Prendi un tag già programmato e controlla che si legga tenendolo in mano.",
              "Appoggialo nel punto scelto, senza togliere la pellicola dell'adesivo.",
              "Avvicina il telefono. Se non succede nulla, lì serve un tag schermato.",
              "Prima di un ordine grande ripeti la prova con un iPhone e con un Android.",
            ],
          },
        ],
      },
      {
        id: "quale",
        title: "Quale tag usare",
        blocks: [
          {
            type: "table",
            caption: "Il tag adatto a ogni superficie",
            head: ["Dove lo attacchi", "Tag adatto"],
            rows: [
              ["Metallo al chiuso: casse, frigo, banchi, armadi", "[Schermato adesivo da 22 mm](/products/tag-schermati-ntag213-22mm)"],
              ["Metallo all'aperto o con acqua: macchinari, quadri, cancelli", "[Schermato IP68 da 30 mm](/products/tag-schermati-ip68-30mm)"],
              ["Legno, plastica, vetro o muro all'aperto o con acqua", "[Tag industriale](/categories/tag-industriali), senza schermatura"],
              ["Legno, plastica, vetro o carta al chiuso", "[Adesivo normale](/categories/sticker-nfc)"],
            ],
          },
        ],
      },
      {
        id: "errori",
        title: "Tre errori da evitare",
        blocks: [
          {
            type: "list",
            items: [
              "Mettere il tag dietro la lamiera. La ferrite protegge dal metallo che sta dietro il tag, non da quello che sta davanti: tra telefono e tag non deve esserci metallo.",
              "Coprirlo con una targhetta metallica. Usa plastica, carta o un adesivo stampato.",
              "Fidarsi di uno spessore improvvisato. Qualche millimetro di gomma a volte aiuta, ma il risultato cambia da un telefono all'altro.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        question: "Un tag schermato funziona anche su legno o plastica?",
        answer: "Sì, si legge su qualsiasi superficie. Se però sei sicuro che dietro non ci sia metallo, un tag normale fa lo stesso lavoro.",
      },
      {
        question: "Il tag normale si rovina se lo appoggio sul metallo?",
        answer: "No. Lontano dal metallo torna a leggersi, purché staccandolo non si pieghi o si strappi l'antenna.",
      },
      {
        question: "Quanto si deve avvicinare il telefono?",
        answer: "Quasi a contatto, con la parte del telefono dove si trova l'antenna: in alto sugli iPhone, di solito al centro o vicino alla fotocamera sugli Android.",
      },
    ],
    productsTitle: "Tag schermati e industriali",
    productsSubtitle: "Gli schermati sono per il metallo, gli industriali per le altre superfici esposte. Prezzi IVA inclusa.",
    productSlugs: ["tag-schermati-ntag213-22mm", "tag-schermati-ip68-30mm", "tag-industriali-ip68-ntag213", "tag-nfc-abs-forati-ip66"],
    useCases: ["tag-nfc-manutenzione", "menu-digitale-nfc", "recensioni-google-nfc"],
    categories: ["tag-schermati", "tag-industriali", "sticker-nfc"],
    sources: [
      {
        label: "IoT For All, interferenze del metallo e ferrite (in inglese)",
        url: "https://www.iotforall.com/nfc-metallic-interference-ferrite-solutions",
      },
    ],
    image: "/uses/tag-nfc-manutenzione.webp",
    publishedAt: FIRST_PUBLISHED,
    updatedAt: FIRST_PUBLISHED,
  },
  {
    slug: "telefoni-compatibili-nfc",
    label: "Quali telefoni leggono i tag NFC",
    metaTitle: "Tag NFC: quali telefoni li leggono",
    metaDescription:
      "Gli iPhone da XS e XR in poi leggono i tag NFC senza app, iPhone 7, 8 e X dal Centro di Controllo, gli Android con l'NFC attivo. E cosa fare se non legge.",
    h1: "Quali telefoni leggono i tag NFC",
    answer:
      "Gli iPhone da XS e XR in poi leggono i tag da soli, senza app. iPhone 7, 8 e X li leggono dal Centro di Controllo. Gli Android li leggono se hanno l'NFC, se è attivo e se lo schermo è sbloccato. Per tutti gli altri metti accanto un QR code.",
    sections: [
      {
        id: "modelli",
        title: "Modello per modello",
        blocks: [
          {
            type: "table",
            caption: "Come leggono i tag NFC i diversi telefoni",
            head: ["Telefono", "Come legge il tag"],
            rows: [
              ["iPhone XR, XS e successivi", "Da solo: avvicini il telefono e tocchi la notifica"],
              ["iPhone 7, 8 e X, versioni Plus comprese", "Apri il Centro di Controllo, tocchi il lettore di tag NFC e avvicini il telefono"],
              ["iPhone 6s, SE del 2016 e precedenti", "Non legge i tag"],
              ["Android con NFC", "NFC attivo nelle impostazioni e schermo sbloccato. Le versioni recenti possono chiedere di toccare una notifica"],
              ["Android senza NFC", "Non legge i tag: serve un QR code"],
            ],
          },
          { type: "p", text: "Non tutti gli Android hanno l'NFC, soprattutto tra i modelli economici. Per controllare basta cercare «NFC» nelle impostazioni: se la voce non c'è, il telefono non lo ha." },
        ],
      },
      {
        id: "dove-appoggiare",
        title: "Dove appoggiare il telefono",
        blocks: [
          { type: "figure", figure: "punto-lettura", caption: "In giallo, la zona del retro da avvicinare al tag." },
          {
            type: "p",
            text: "È la causa più banale delle letture mancate. L'antenna degli iPhone è in alto, vicino al bordo superiore. Sugli Android cambia secondo il modello: di solito è al centro del retro o vicino alla fotocamera. Avvicina fino quasi a toccare e resta fermo un secondo.",
          },
        ],
      },
      {
        id: "non-legge",
        title: "Se il tag non si legge",
        blocks: [
          { type: "p", text: "Su iPhone controlla queste quattro cose, perché ognuna ferma la lettura automatica:" },
          {
            type: "list",
            items: [
              "La fotocamera è aperta. Capita spesso quando accanto al tag c'è un QR code.",
              "Wallet è aperto.",
              "La modalità aereo è attiva.",
              "Il telefono è stato riacceso e non ancora sbloccato.",
            ],
          },
          { type: "p", text: "Su Android controlla che l'NFC sia attivo e lo schermo sbloccato. Poi, su qualsiasi telefono:" },
          {
            type: "list",
            items: [
              "Togli la cover se ha una piastra metallica, una calamita o delle carte dentro.",
              "Prova con un secondo telefono: se legge, il tag è a posto.",
              "Guarda la superficie: su metallo un tag normale non funziona. Ne parliamo nella [guida ai tag sul metallo](/guide/tag-nfc-su-metallo).",
            ],
          },
        ],
      },
      {
        id: "cosa-scrivere",
        title: "Cosa scrivere accanto al tag",
        blocks: [
          {
            type: "p",
            text: "Chi non ha mai usato un tag non sa cosa succede. Scrivi il gesto e il risultato, per esempio «Avvicina la parte alta del telefono e apri il menu». Se aggiungi un QR code, tieni le due istruzioni separate: trovi come fare in [NFC o QR code](/guide/nfc-o-qr-code).",
          },
        ],
      },
    ],
    faq: [
      {
        question: "Il cliente deve installare un'app?",
        answer: "No, se il tag contiene un link. Il telefono lo riconosce da solo e lo apre nel browser, o nell'app collegata a quell'indirizzo se è già installata.",
      },
      {
        question: "Funziona senza internet?",
        answer: "La lettura del tag sì, ma per aprire la pagina serve la connessione. Se nel locale il segnale è debole, metti in evidenza il Wi-Fi per gli ospiti.",
      },
      {
        question: "Il telefono può leggere un tag per sbaglio, da lontano?",
        answer: "No. L'NFC funziona a pochi centimetri e su iPhone, se il telefono è bloccato, viene chiesto di sbloccarlo prima di aprire il contenuto.",
      },
    ],
    productsTitle: "Tag leggibili da iPhone e Android",
    productsSubtitle: "Tutti con chip NTAG213. Prezzi IVA inclusa, programmazione compresa.",
    productSlugs: ["tag-nfc-ntag213-38mm", "tag-nfc-ntag213-22mm-bianchi", "tessere-nfc-pvc-ntag213", "tag-nfc-ntag213-logo"],
    useCases: ["recensioni-google-nfc", "menu-digitale-nfc", "biglietti-da-visita-nfc", "tag-nfc-manutenzione"],
    categories: ["sticker-nfc", "tessere-nfc", "gadget-nfc"],
    sources: [SOURCE.appleModels, SOURCE.appleBackground, SOURCE.android],
    image: "/uses/recensioni-google-nfc.webp",
    publishedAt: FIRST_PUBLISHED,
    updatedAt: FIRST_PUBLISHED,
  },
  {
    slug: "programmare-tag-nfc",
    label: "Programmare e riscrivere un tag NFC",
    metaTitle: "Come programmare un tag NFC e cambiare il link",
    metaDescription:
      "Come programmare un tag NFC con il telefono, riscriverlo o bloccarlo in sola lettura. E come cambiare la pagina che si apre senza toccare i tag.",
    h1: "Come programmare un tag NFC e cambiare il link",
    answer:
      "Con un'app NFC sul telefono scrivi il link nel tag in pochi secondi, e puoi riscriverlo quando vuoi se nessuno lo ha bloccato. Se li ordini già programmati, il lavoro è incluso nel prezzo. Per cambiare pagina senza toccare i tag, usa un indirizzo che controlli tu.",
    sections: [
      {
        id: "con-il-telefono",
        title: "Programmarlo con il telefono",
        blocks: [
          {
            type: "steps",
            items: [
              "Installa un'app per scrivere i tag, per esempio NFC Tools o NFC TagWriter di NXP. Ci sono per iPhone e per Android.",
              "Scegli di scrivere un link (URL) e incolla l'indirizzo completo, con https://.",
              "Avvicina il tag al telefono e aspetta la conferma. Se l'app non lo trova, guarda [dove appoggiare il telefono](/guide/telefoni-compatibili-nfc).",
              "Chiudi l'app e leggi il tag come farebbe un cliente.",
              "Solo adesso, se serve, bloccalo.",
            ],
          },
          {
            type: "p",
            text: "Per far partire una telefonata, un'email, un SMS o una mappa la procedura è la stessa e funziona su iPhone e Android. Per il Wi-Fi degli ospiti conviene un QR code: Apple non lo prevede tra i contenuti che l'iPhone legge da solo.",
          },
        ],
      },
      {
        id: "cambiare-link",
        title: "Cambiare il link in seguito",
        blocks: [
          {
            type: "p",
            text: "Riscrivere va bene per pochi tag. Con venti tavoli vuol dire fare il giro della sala ogni volta, e se i tag sono bloccati non si può.",
          },
          {
            type: "p",
            text: "La strada comoda è scrivere nei tag un indirizzo del tuo sito, per esempio tuosito.it/menu, e cambiare solo quello che c'è dietro. I tag restano gli stessi per anni.",
          },
          {
            type: "p",
            text: "Attenzione ai servizi che accorciano i link: se chiudono, o se smetti di pagarli, tutti i tuoi tag puntano a una pagina che non esiste più.",
          },
        ],
      },
      {
        id: "bloccare",
        title: "Bloccarlo o lasciarlo libero",
        blocks: [
          {
            type: "p",
            text: "Un tag libero può essere riscritto da chiunque abbia un'app e lo raggiunga col telefono. Su un banco aperto al pubblico è un rischio da considerare: qualcuno potrebbe sostituire il tuo link con il suo.",
          },
          {
            type: "table",
            caption: "Cosa cambia tra tag libero, con password e bloccato (NTAG213 e NTAG216)",
            head: ["", "Libero", "Con password", "Bloccato"],
            rows: [
              ["Chi può cambiarlo", "Chiunque abbia un'app", "Chi conosce la password", "Nessuno, nemmeno tu"],
              ["Se vuoi riscriverlo", "Puoi sempre", "Puoi, con la password", "Non puoi più: il blocco è definitivo"],
              ["Dove usarlo", "Prove, casa, ufficio", "Luoghi pubblici, se vuoi poterlo riscrivere", "Luoghi pubblici, con un indirizzo che controlli tu"],
            ],
          },
        ],
      },
      {
        id: "da-noi",
        title: "Farli programmare da noi",
        blocks: [
          {
            type: "p",
            text: "Nella scheda del prodotto scegli «Già programmati» e incolla il link: è incluso nel prezzo. Se ogni pezzo deve aprire una pagina diversa lascia il campo vuoto e mandaci un file CSV dopo l'ordine, con un link per riga.",
          },
          {
            type: "p",
            text: "Se i tag andranno in un luogo pubblico, scrivici prima dell'ordine: decidiamo insieme se conviene bloccarli.",
          },
        ],
      },
    ],
    faq: [
      {
        question: "Quante volte si può riscrivere un tag?",
        answer: "NXP dichiara almeno 100.000 scritture per i chip NTAG213 e NTAG216: nell'uso normale non ci arrivi mai.",
      },
      {
        question: "Qualcuno può copiare il mio tag?",
        answer: "Può leggere il link e scriverlo su un altro tag. Per un menu o una pagina contatti non è un problema. Se devi dimostrare che un prodotto è originale serve un chip NTAG424 DNA.",
      },
      {
        question: "Ho bloccato un tag con il link sbagliato: si recupera?",
        answer: "No, il blocco è definitivo. L'unica possibilità è cambiare la pagina a quell'indirizzo, se è tua. Per questo conviene provare il tag prima di bloccarlo.",
      },
    ],
    productsTitle: "Tag da programmare o già programmati",
    productsSubtitle: "Lo scegli nella scheda prodotto, allo stesso prezzo. IVA inclusa.",
    productSlugs: ["tag-nfc-ntag213-38mm", "tag-nfc-ntag213-22mm-bianchi", "tag-nfc-ntag216-25mm", "tessere-nfc-pvc-ntag213"],
    useCases: ["recensioni-google-nfc", "menu-digitale-nfc", "biglietti-da-visita-nfc", "tag-nfc-manutenzione"],
    categories: ["sticker-nfc", "tessere-nfc", "gadget-nfc", "tag-industriali", "soluzioni-nfc"],
    sources: [SOURCE.ntag21x, SOURCE.appleBackground],
    image: "/uses/biglietti-da-visita-nfc.webp",
    publishedAt: FIRST_PUBLISHED,
    updatedAt: FIRST_PUBLISHED,
  },
  {
    slug: "nfc-o-qr-code",
    label: "NFC o QR code",
    metaTitle: "NFC o QR code: quale conviene usare",
    metaDescription:
      "NFC o QR code per menu, recensioni e biglietti da visita: differenze su telefoni, distanza, costi e modifiche. E come usarli insieme senza confondere.",
    h1: "NFC o QR code: quale conviene",
    answer:
      "Il QR code costa solo la stampa e lo legge ogni telefono con una fotocamera recente, anche da lontano. L'NFC è più rapido: avvicini il telefono, senza inquadrare. Al banco, al tavolo o su una tessera conviene usarli insieme, con lo stesso indirizzo.",
    sections: [
      {
        id: "differenze",
        title: "Le differenze che contano",
        blocks: [
          {
            type: "table",
            caption: "NFC e QR code a confronto",
            head: ["", "NFC", "QR code"],
            rows: [
              ["Il gesto", "Avvicini il telefono", "Apri la fotocamera e inquadri"],
              ["Distanza", "Pochi centimetri", "Anche metri, se il codice è grande"],
              ["Telefoni", "[Quelli con NFC](/guide/telefoni-compatibili-nfc)", "Quasi tutti"],
              ["Costo", "Un tag per ogni punto", "Solo la stampa"],
              ["Cambiare il link", "Si riscrive il tag, se non è bloccato", "Si ristampa il codice"],
              ["Luce e usura", "Si legge al buio e sotto la grafica", "Servono luce e una stampa pulita"],
              ["Sul metallo", "Serve un [tag schermato](/guide/tag-nfc-su-metallo)", "Nessun problema"],
            ],
          },
        ],
      },
      {
        id: "solo-qr",
        title: "Quando basta il QR code",
        blocks: [
          {
            type: "list",
            items: [
              "Vetrine, manifesti e striscioni: chi guarda è lontano.",
              "Volantini e confezioni in grandi quantità, dove un chip per copia costerebbe troppo.",
              "Il Wi-Fi per gli ospiti: gli iPhone lo leggono da un QR code, non da un tag.",
            ],
          },
        ],
      },
      {
        id: "meglio-nfc",
        title: "Quando l'NFC fa la differenza",
        blocks: [
          {
            type: "list",
            items: [
              "Alla cassa, per le [recensioni Google](/soluzioni/recensioni-google-nfc): il cliente ha un attimo e il telefono spesso già in mano.",
              "Sul [biglietto da visita](/soluzioni/biglietti-da-visita-nfc): lo avvicini e la pagina si apre, senza aspettare che l'altro inquadri.",
              "Su [macchinari e attrezzi](/soluzioni/tag-nfc-manutenzione), dove un codice stampato si graffia o si sporca.",
              "Nei [braccialetti per eventi](/soluzioni/braccialetti-nfc-eventi), dove all'ingresso si leggono in fila, uno dopo l'altro.",
            ],
          },
        ],
      },
      {
        id: "insieme",
        title: "Come usarli insieme",
        blocks: [
          {
            type: "steps",
            items: [
              "Usa la stessa pagina per tutti e due, su un indirizzo che controlli tu.",
              "Separa le istruzioni: «Avvicina il telefono» da una parte, «Oppure inquadra il codice» dall'altra. Con la fotocamera aperta l'iPhone smette di cercare i tag.",
              "Aggiungi una sigla diversa in fondo ai due link, per esempio ?da=nfc e ?da=qr: nelle statistiche del sito vedrai quale viene usato.",
              "Prova entrambi con un iPhone e con un Android, nel punto in cui staranno.",
            ],
          },
          {
            type: "p",
            text: "Controllali ogni tanto. Un QR code si può coprire con un adesivo e un tag libero si può riscrivere: nella guida su [come programmare un tag](/guide/programmare-tag-nfc) spieghiamo come bloccarlo.",
          },
        ],
      },
    ],
    faq: [
      {
        question: "Potete stampare anche il QR code sulla tessera?",
        answer: "Sì, basta inserirlo nella grafica che ci mandi. Se ogni tessera deve avere un QR code diverso chiedici prima un preventivo.",
      },
      {
        question: "Un QR code scade?",
        answer: "No, se contiene direttamente il tuo indirizzo. Possono smettere di funzionare quelli «dinamici», che passano da un servizio esterno, se il servizio chiude o l'abbonamento finisce.",
      },
      {
        question: "Per un tag NFC si paga un abbonamento?",
        answer: "No. Paghi il tag una volta sola: il link è scritto nel chip.",
      },
    ],
    productsTitle: "Da affiancare al tuo QR code",
    productsSubtitle: "Prezzi IVA inclusa, programmazione dei chip compresa.",
    productSlugs: ["tessere-nfc-pvc-ntag213", "tag-nfc-ntag213-logo", "tag-nfc-ntag213-38mm", "tag-nfc-ntag213-22mm-bianchi"],
    useCases: ["menu-digitale-nfc", "recensioni-google-nfc", "biglietti-da-visita-nfc"],
    categories: ["sticker-nfc", "tessere-nfc"],
    sources: [SOURCE.appleBackground, SOURCE.android],
    image: "/uses/menu-digitale-nfc.webp",
    publishedAt: FIRST_PUBLISHED,
    updatedAt: FIRST_PUBLISHED,
  },
];

export function getGuide(slug: string): Guide | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

const toLink = (g: Guide) => ({ href: `/guide/${g.slug}`, label: g.label });

export function guideLinksForUseCase(useCaseSlug: string) {
  return GUIDES.filter((g) => g.useCases.includes(useCaseSlug)).map(toLink);
}

export function guideLinksForCategory(categorySlug: string) {
  return GUIDES.filter((g) => g.categories.includes(categorySlug)).map(toLink);
}

/** Spezza un testo nei suoi pezzi: stringhe semplici e link interni [testo](/percorso). */
export function parseGuideText(text: string): (string | { label: string; href: string })[] {
  const parts: (string | { label: string; href: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)/g)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ label: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
