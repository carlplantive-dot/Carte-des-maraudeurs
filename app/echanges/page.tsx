import type { Metadata } from "next";
import { redirect } from "next/navigation";
import VueEchanges from "@/components/echanges/VueEchanges";
import { CANAUX_ECHANGES, CANAUX_FAMILLES } from "@/data/canaux";
import { CanalId } from "@/types/communaute";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Échanges",
  description:
    "Les canaux des maraudes, des paroisses, des commerçants et des donateurs du cœur de Paris, avec les contacts utiles de chacun.",
};

export default async function PageEchanges({ searchParams }: { searchParams: Promise<{ canal?: string }> }) {
  const { canal } = await searchParams;
  // Anciens liens (/echanges/paroisses) : la conversation a maintenant sa propre adresse.
  if (canal && CANAUX_ECHANGES.includes(canal as CanalId)) redirect(`/echanges/${canal}`);
  return <VueEchanges canal={CANAUX_FAMILLES[0]} mode="liste" />;
}
