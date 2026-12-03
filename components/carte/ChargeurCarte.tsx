"use client";

import dynamic from "next/dynamic";
import { LogoMarque } from "@/components/brand/Logo";
import type { DonneesCarte } from "@/components/carte/ExplorateurCarte";

/** La carte ne s'affiche que dans le navigateur (Leaflet a besoin de `window`). */
const ExplorateurCarte = dynamic(() => import("@/components/carte/ExplorateurCarte"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[calc(100dvh_-_4rem_-_4.75rem_-_env(safe-area-inset-bottom))] min-h-[28rem] flex-col items-center justify-center gap-4 bg-creme-fonce text-encre-douce lg:h-[calc(100dvh_-_4rem)]">
      <LogoMarque className="h-16 w-auto animate-pulse" />
      <p className="text-sm font-semibold">Chargement de la carte…</p>
    </div>
  ),
});

export default function ChargeurCarte({ donnees }: { donnees: DonneesCarte }) {
  return <ExplorateurCarte donnees={donnees} />;
}
