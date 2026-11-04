import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getShippingSettings } from "@/app/admin/actions/shipping";
import {
  getSpedireProConfig,
  getSpedireProWebhookLogs,
} from "@/lib/spedirepro-server";
import ShippingAdminClient from "./ShippingAdminClient";

export const metadata = { title: "Tariffe Spedizione & SpedirePRO | Admin" };

export default async function AdminSpedizioniPage() {
  const user = await getUser();
  if (!user || user.role !== "admin") redirect("/admin");

  const [config, spedireProConfig, spedireProLogs] = await Promise.all([
    getShippingSettings(),
    getSpedireProConfig(),
    getSpedireProWebhookLogs(),
  ]);

  return (
    <ShippingAdminClient
      initialConfig={config}
      initialSpedireProConfig={spedireProConfig}
      initialSpedireProLogs={spedireProLogs}
    />
  );
}
