import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VueEchanges from "@/components/echanges/VueEchanges";
import { CANAUX, CANAUX_ECHANGES } from "@/data/canaux";
import { ORDRE_TYPES } from "@/data/coordination";
import { CanalId, TypeMessage } from "@/types/communaute";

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
  // Canal Maraudes : « /echanges/coordination?ecrire=urgence » ouvre la zone d'écriture sur ce type.
  const { ecrire, vue } = await searchParams;
  const typeInitial = canal === "coordination" && ORDRE_TYPES.includes(ecrire as TypeMessage) ? (ecrire as TypeMessage) : undefined;
  const ongletInitial = canal === "coordination" && (vue === "suivre" || vue === "equipes") ? vue : undefined;
  return <VueEchanges canal={canal} mode="conversation" typeInitial={typeInitial} ongletInitial={ongletInitial} />;
}
