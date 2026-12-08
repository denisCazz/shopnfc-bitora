import Footer from "@/components/Footer";
import LandingHeader from "@/components/LandingHeader";
import { getUser } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/seo";
import ReferralClient from "./ReferralClient";

export const metadata = {
  ...buildPageMetadata({
    title: "Come ci hai conosciuto?",
    description: "Dicci in un clic come hai conosciuto Shop NFC Bitora.",
    path: "/come-ci-hai-conosciuto",
  }),
  robots: { index: false, follow: false },
};

export default async function ComeCiHaiConosciutoPage({
  searchParams,
}: {
  searchParams: Promise<{ rif?: string }>;
}) {
  const [{ rif }, user] = await Promise.all([searchParams, getUser()]);
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <LandingHeader user={user} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-10">
        <ReferralClient quoteRef={(rif || "").slice(0, 60)} />
      </main>
      <Footer />
    </div>
  );
}
