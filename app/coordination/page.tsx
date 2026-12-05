import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import Canal from "@/components/communaute/Canal";
import type { Onglet } from "@/components/communaute/Coordination";
import AvisDemo from "@/components/ui/AvisDemo";
import { CANAUX, ROLE_PAR_CANAL } from "@/data/canaux";
import { ORDRE_TYPES } from "@/data/coordination";
import { listerMessages } from "@/lib/communaute";
import { repasDuJour, tourneesDuSoir } from "@/lib/echanges";
import { store } from "@/lib/store";
import { TypeMessage } from "@/types/communaute";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coordination solidaire",
  description: "Les maraudes du cœur de Paris se coordonnent en direct : zones couvertes ce soir, repas du jour, besoins et urgences à suivre.",
};

const ONGLETS: Onglet[] = ["soir", "fil", "carte", "repas"];

/**
 * La coordination solidaire : le canal des maraudes, en page à part (bouton
 * rouge de la barre du bas). Pensée pour servir en tournée, au pouce.
 */
export default async function PageCoordination({ searchParams }: { searchParams: Promise<{ ecrire?: string; vue?: string }> }) {
  const { ecrire, vue } = await searchParams;
  const [initial, ceSoir, repas] = await Promise.all([listerMessages("coordination"), tourneesDuSoir(), repasDuJour()]);
  const typeInitial = ORDRE_TYPES.includes(ecrire as TypeMessage) ? (ecrire as TypeMessage) : undefined;
  const ongletInitial = ONGLETS.includes(vue as Onglet) ? (vue as Onglet) : undefined;
  const persistant = store.infos().persistant;

  return (
    <div className="flex h-[calc(100dvh_-_4rem_-_4.75rem_-_env(safe-area-inset-bottom))] min-h-[30rem] flex-col bg-creme lg:h-[calc(100dvh_-_72px)]">
      <h1 className="sr-only lg:hidden">{CANAUX.coordination.nom}</h1>
      <div className="hidden flex-shrink-0 border-b border-sable bg-papier px-3 lg:block lg:px-6">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 py-2 lg:py-3">
          <h1 className="font-display text-[24px] font-extrabold leading-tight text-encre">{CANAUX.coordination.nom}</h1>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[14px] font-semibold text-encre-douce">
            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#3FAE6A]" aria-hidden />
            <span className="truncate">En direct · les maraudes du quartier</span>
          </span>
          <Link
            href="/echanges/coordination/contacts"
            className="inline-flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full border border-sable-fonce px-3 text-[14px] font-bold text-encre hover:border-or"
          >
            <Users className="h-4 w-4" aria-hidden />
            Contacts
          </Link>
        </div>
      </div>
      {!persistant && (
        <div className="flex-shrink-0 px-3 pt-3 lg:px-6">
          <div className="mx-auto max-w-[760px]">
            <AvisDemo persistant={persistant} />
          </div>
        </div>
      )}
      <Canal
        canal="coordination"
        initial={initial}
        roleParDefaut={ROLE_PAR_CANAL.coordination}
        ceSoir={ceSoir}
        repas={repas}
        typeInitial={typeInitial}
        ongletInitial={ongletInitial}
      />
    </div>
  );
}
