/**
 * Alias `/api/webhook` per SpedirePRO.
 * Nella schermata di configurazione SpedirePRO il placeholder mostra `https://www.iltuoshop.it/api/webhook`:
 * esponiamo sia `/api/webhooks/spedirepro` sia `/api/webhook` così entrambi gli URL funzionano.
 */
export { GET, HEAD, OPTIONS, POST } from "@/app/api/webhooks/spedirepro/route";
