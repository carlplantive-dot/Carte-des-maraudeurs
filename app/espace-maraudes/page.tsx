import type { Metadata } from "next";
import EspaceMaraudes from "@/components/maraudes/EspaceMaraudes";

export const metadata: Metadata = {
  title: "Espace des maraudes",
  description: "Les signalements de personnes du quartier, réservés aux maraudes.",
  robots: { index: false, follow: false },
};

export default async function PageEspaceMaraudes({ searchParams }: { searchParams: Promise<{ desabonnement?: string }> }) {
  const { desabonnement } = await searchParams;
  return <EspaceMaraudes desabonnement={desabonnement === "ok" ? "ok" : desabonnement ? "erreur" : undefined} />;
}
