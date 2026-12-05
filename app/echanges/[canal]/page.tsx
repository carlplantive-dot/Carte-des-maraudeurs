import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

export default async function PageCanal({ params }: Params) {
  const canal = lireCanal((await params).canal);
  if (!canal) notFound();
  return <VueEchanges canal={canal} mode="conversation" />;
}
