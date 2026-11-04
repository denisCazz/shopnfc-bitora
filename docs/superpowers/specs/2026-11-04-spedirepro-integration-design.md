# Specifica di Design: Integrazione SpedirePRO per Shop NFC Bitora

**Data:** 2026-11-04  
**Progetto:** `shopnfc-bitora` (`C:\Users\U1795\Desktop\bitora_clienti\shopnfc-bitora`)  
**Stato:** Approvato

---

## 1. Obiettivo

Integrare la piattaforma **SpedirePRO by Alsendo** all'interno di **Shop NFC Bitora** per consentire:
1. **Configurazione guidata da pannello Admin** (`/admin/spedizioni`): copia dell'URL Webhook pronto da incollare nella dashboard SpedirePRO (*Impostazioni → Integrazioni → API*), salvataggio della **Chiave API SpedirePRO**, test connessione e saldo wallet, indirizzo mittente predefinito Bitora e dimensioni/peso standard dei colli NFC.
2. **Endpoint Webhook ricezione eventi SpedirePRO** (`/api/webhooks/spedirepro` e alias `/api/webhook`): risposta immediata al test di connessione SpedirePRO (`GET`/`HEAD`/`POST` di verifica) e ricezione in tempo reale degli eventi di cambio stato spedizione, numero di tracking (`tracker`), corriere ed etichetta, sincronizzando automaticamente sia gli **Ordini Sito Web** (`orders` + `order_tracking_meta_map`) sia i **Tracking Clienti Diretti Extra-Sito** (`custom_trackings_list`), con invio email automatico al cliente (protetto dal sistema anti-duplicato `fingerprint`).
3. **Creazione spedizioni, comparazione tariffe e stampa etichetta PDF dall'Admin** (`/admin/tracking` e `/admin/orders`): modale "Spedisci con SpedirePRO" precompilato con i dati destinatario dell'ordine, calcolo quotazioni corrieri live (`POST /public-api/v1/get-quotes`), creazione spedizione (`POST /public-api/v1/create-label`), salvataggio del riferimento SpedirePRO e download dell'etichetta PDF (`POST /public-api/v1/get-label`).

---

## 2. Architettura e Approccio Scelto

Tra gli approcci valutati:
- **Approccio A (Scelto — Client Server-Side Nativo + Webhook Unificato + Pannello Admin):** modulo TypeScript server-side dedicato (`lib/spedirepro.ts`) che dialoga con `https://www.spedirepro.com/public-api/v1`, configurazione persistita in `app_settings` (`key = "spedirepro"`) con fallback a variabili d'ambiente (`SPEDIREPRO_API_KEY`, `SPEDIREPRO_WEBHOOK_SECRET`), endpoint webhook `/api/webhooks/spedirepro` (e `/api/webhook`) collegato direttamente alla pipeline `tracking-server.ts`, e azioni Admin in `/admin/tracking`, `/admin/orders` e `/admin/spedizioni`.
- **Approccio B (Solo Webhook passivo):** scartato perché costringerebbe a copiare manualmente gli indirizzi dei clienti sul portale SpedirePRO.
- **Approccio C (Sostituzione tariffe checkout con live quote SpedirePRO):** scartato per non alterare la logica di business esistente degli scaglioni Italia/Isole/Europa al checkout.

---

## 3. Componenti e Moduli

### 3.1 `lib/spedirepro.ts` — Client API & Tipi SpedirePRO
- **Configurazione (`SpedireProConfig`):**
  - `apiKey`: string (da `app_settings` o `process.env.SPEDIREPRO_API_KEY`)
  - `webhookSecret`: string opzionale per validazione token querystring/header
  - `enabled`: boolean
  - `autoNotifyCustomer`: boolean (default `true` — invia email stato ordine quando il webhook aggiorna lo stato)
  - `sender`: `{ name, company, street, city, postcode, province, country, phone, email }` (default: *Bitora di Denis Cazzulo, 10022 Carmagnola (TO), IT, +393514979670, info@bitora.it*)
  - `defaultPackage`: `{ width: 20, height: 15, depth: 5, weight: 0.5 }` (cm / kg)
- **Metodi API (`https://www.spedirepro.com/public-api/v1`):**
  - `getSpedireProAccount()` → `GET /me` e `GET /wallet`: verifica validità API key, restituisce nome account, email e credito wallet (`credits_amount`).
  - `getSpedireProCouriers()` → `GET /couriers`: elenco corrieri abilitati con alias e servizi.
  - `getSpedireProQuotes(params)` → `POST /get-quotes`: quotazioni corrieri per mittente, destinatario e colli (`packages`).
  - `createSpedireProShipment(params)` → `POST /create-label`: crea la spedizione su SpedirePRO con `merchant_reference` / `order_reference` impostato al codice ordine (`#15/A` o `BIT-2026-XXXX`).
  - `getSpedireProShipment(query)` → `POST /shipment`: recupera dettagli spedizione per `reference`, `tracker`, `order_reference` o `merchant_reference`.
  - `getSpedireProLabelUrl(reference)` → `POST /get-label`: ottiene l'URL di download del PDF della lettera di vettura (`url`, `expire`).
- **Mappatura Stati e Corrieri (`mapSpedireProStatusToDetailed`, `mapSpedireProCourierToCarrierCode`):**
  - Converte gli stati SpedirePRO (es. creata/elaborazione → `ready_to_ship`, spedita/ritirata → `shipped`, in transito → `in_transit`, in consegna → `out_for_delivery`, consegnata → `delivered`, giacenza/errore/eccezione → `exception`, annullata → `cancelled`) in `DetailedTrackingStatus` e `OrderStatus`.
  - Converte i nomi/alias corriere SpedirePRO (BRT,SDA, Poste/Crono, GLS, DHL, UPS, FedEx, TNT, InPost) in `CarrierCode`.

### 3.2 Endpoint Webhook: `app/api/webhooks/spedirepro/route.ts` e `app/api/webhook/route.ts`
- **Verifica connessione SpedirePRO (`GET`, `HEAD`, `OPTIONS`, o `POST` di check-connection vuoto/ping):**
  - Quando l'utente clicca "Salva" nel wizard SpedirePRO, il backend SpedirePRO invia una richiesta di verifica all'URL inserito. L'endpoint risponde sempre `200 OK` con `{ status: "ok", error: 0, data: [] }` per superare il controllo `check-connection` di SpedirePRO.
- **Ricezione Eventi SpedirePRO (`POST`):**
  - Estrae in modo resiliente i campi dal payload JSON di SpedirePRO:
    - Riferimento ordine: `merchant_reference`, `order_reference`, `reference`, `riferimento`, `order_id`
    - Riferimento interno SpedirePRO: `reference` / `shipment_reference`
    - Tracking number corriere: `tracker`, `tracking_number`, `numero_spedizione`, `awb`
    - Corriere: `courier`, `carrier`, `nome_corriere`, `courier_slug`
    - Stato: `status`, `state`, `status_spedizione`, `event`
    - URL etichetta eventuale: `label_url`, `label`
    - Descrizione / Location evento: `description`, `message`, `location`, `city`
  - Cerca l'ordine corrispondente:
    1. Nei **Custom Trackings** (`custom_trackings_list`) per `code`, `spedireProReference` o `carrierTrackingNumber`.
    2. Negli **Ordini Sito Web** (`orders` + `order_tracking_meta_map`) per ID ordine (`15`, `15/A`, `ORD-15`), `spedireProReference` o `trackingNumber`.
  - Aggiorna stato, codice tracking corriere, corriere, cronologia eventi (`history`), `spedireProReference`, e invia automaticamente l'email di aggiornamento al cliente (se `autoNotifyCustomer` è attivo e l'impronta `fingerprint` è nuova).
  - Registra gli ultimi 30 webhook ricevuti in `app_settings` (`spedirepro_webhook_logs`) per ispezione e debug immediato dal pannello Admin.

### 3.3 Estensione Metadati Tracking (`lib/tracking.ts`)
- Aggiunta dei campi opzionali su `OrderTrackingMeta` e `CustomTrackingRecord`:
  - `spedireProReference?: string | null`
  - `spedireProCourier?: string | null`
  - `spedireProLabelUrl?: string | null`
  - `spedireProStatus?: string | null`

### 3.4 Server Actions Admin (`app/admin/actions/spedirepro.ts`)
- `getSpedireProSettings()` / `saveSpedireProSettings(config)`
- `testSpedireProConnection()` (verifica API key e restituisce saldo wallet e corrieri attivi)
- `quoteSpedireProForOrder(input)` (calcola tariffe corrieri per un ordine sito o tracking diretto)
- `createSpedireProShipmentForOrder(input)` (crea la spedizione su SpedirePRO, aggiorna ordine/tracking con il riferimento e numero tracking se già disponibile, e restituisce l'eventuale etichetta)
- `fetchSpedireProLabel(reference)` (recupera il link PDF aggiornato della lettera di vettura da `/public-api/v1/get-label`)
- `syncSpedireProShipmentStatus(referenceOrTracker)` (sincronizzazione manuale da `/public-api/v1/shipment`)

### 3.5 Interfaccia Admin (`/admin/spedizioni` e `/admin/tracking`)
1. **In `/admin/spedizioni` (`ShippingAdminClient.tsx`):**
   - Nuova sezione **Integrazione SpedirePRO API & Webhook** con:
     - Box **Indirizzo Webhook da incollare su SpedirePRO** (`https://<dominio>/api/webhooks/spedirepro` e `https://<dominio>/api/webhook`) con pulsante "Copia URL" in 1 click.
     - Input **Chiave API SpedirePRO** + pulsante **Verifica Connessione & Saldo Wallet**.
     - Form **Indirizzo Mittente Predefinito** e **Dimensioni Collo Standard**.
     - Log compatto degli ultimi eventi webhook ricevuti.
2. **In `/admin/tracking` (`TrackingAdminClient.tsx`):**
   - Su ogni card (sia *Ordini Sito Web* sia *Clienti Diretti Extra-Sito*), pulsante **"Spedisci con SpedirePRO"** (o **"Etichetta PDF / Sincronizza SpedirePRO"** se già creata).
   - Modale interattivo per verificare indirizzo destinatario, peso/dimensioni collo, confrontare i prezzi dei corrieri SpedirePRO in tempo reale, generare la spedizione con 1 click e scaricare l'etichetta PDF.

---

## 4. Gestione Errori e Sicurezza
- La Chiave API SpedirePRO non viene mai esposta al client pubblico: tutte le chiamate verso `spedirepro.com/public-api/v1` avvengono esclusivamente in Server Actions protette da autenticazione `admin` (`getUser()`).
- Se l'API SpedirePRO restituisce errori di validazione (es. CAP/città non congruenti o credito wallet insufficiente), il messaggio viene mostrato chiaramente all'admin nel modale senza corrompere lo stato dell'ordine.
- Il webhook gestisce qualsiasi payload malformato o evento sconosciuto rispondendo `200 OK` (per evitare disattivazioni automatiche del bridge su SpedirePRO) e salvando il payload nel log diagnostico admin.

---

## 5. Piano di Verifica e Test
- **Unit & Integration Test:** verifica del mapper di stati/corrieri SpedirePRO, del parser del payload webhook (incluso il check-connection di SpedirePRO e l'aggiornamento ordine/tracking) e della costruzione delle richieste API.
- **Build & Typecheck:** esecuzione di `npx tsc --noEmit` e `npm run build` sul progetto `shopnfc-bitora` senza errori.
