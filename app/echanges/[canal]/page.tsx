import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import VueEchanges from "@/components/echanges/VueEchanges";
import { CANAUX, CANAUX_ECHANGES } from "@/data/canaux";
import { CanalId } from "@/types/communaute";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ canal: string }> };

function lireCanal(canal: string): CanalId | null {
  return CANAUX_ECHANGES.includes(canal as CanalId) ? (canal as CanalId) : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const canal = lireCanal((await params).canal);
  if (!canal) return { title: "Canal introuvable" };
  return { title: `${CANAUX[canal].nom} · Échanges`, description: CANAUX[canal].description };
}

export default async function PageCanal({ params, searchParams }: Params & { searchParams: Promise<{ ecrire?: string; vue?: string }> }) {
  const canal = lireCanal((await params).canal);
  if (!canal) notFound();
  // La coordination a sa propre page (bouton rouge de la barre du bas).
  if (canal === "coordination") {
    const { ecrire, vue } = await searchParams;
    const q = new URLSearchParams();
    if (ecrire) q.set("ecrire", ecrire);
    if (vue) q.set("vue", vue === "suivre" ? "soir" : vue);
    redirect(`/coordination${q.size ? `?${q}` : ""}`);
  }
  return <VueEchanges canal={canal} mode="conversation" />;
}
