import type { Metadata } from "next";
import Canal from "@/components/communaute/Canal";
import type { Onglet } from "@/components/communaute/Coordination";
import AvisDemo from "@/components/ui/AvisDemo";
import { CANAUX, ROLE_PAR_CANAL } from "@/data/canaux";
import { COORDINATION_RESERVEE, ORDRE_TYPES } from "@/data/coordination";
import { espaceMaraudesActive } from "@/lib/api";
import { estGeste } from "@/lib/client/gestes";
import { lireCoordination, listerMaraudesInscrites } from "@/lib/communaute";
import { repasDuJour, tourneesDuJour } from "@/lib/echanges";
import { store } from "@/lib/store";
import { TypeMessage } from "@/types/communaute";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coordination solidaire",
  description: "Les maraudes du cœur de Paris se coordonnent en direct : zones couvertes ce soir, repas du jour, besoins et urgences à suivre.",
};

// Anciens liens (« carte », « repas », « suivre ») : tout est maintenant dans « Ce soir ».
const ONGLET_DE: Record<string, Onglet> = { soir: "soir", carte: "soir", repas: "soir", suivre: "soir", fil: "fil" };

/**
 * La coordination solidaire : le canal des maraudes, en page à part (onglet
 * de la barre du bas). Pensée pour servir en tournée, au pouce. Quand un code
 * d'équipe existe, le public n'en voit que l'essentiel (qui passe où, les
 * repas) : le fil et les lieux précis ne s'ouvrent qu'avec le code.
 */
export default async function PageCoordination({ searchParams }: { searchParams: Promise<{ ecrire?: string; vue?: string; geste?: string }> }) {
  const { ecrire, vue, geste } = await searchParams;
  const [initial, ceSoir, repas, inscrites] = await Promise.all([
    lireCoordination(COORDINATION_RESERVEE && espaceMaraudesActive() ? "public" : "fil"),
    tourneesDuJour(),
    repasDuJour(),
    listerMaraudesInscrites().then((r) => r.maraudes).catch(() => []),
  ]);
  const typeInitial = ORDRE_TYPES.includes(ecrire as TypeMessage) ? (ecrire as TypeMessage) : undefined;
  const ongletInitial = vue && Object.hasOwn(ONGLET_DE, vue) ? ONGLET_DE[vue] : undefined;
  const persistant = store.infos().persistant;

  return (
    <div className="flex h-[calc(100dvh_-_4rem_-_4.75rem_-_env(safe-area-inset-bottom))] min-h-[30rem] flex-col bg-creme lg:h-[calc(100dvh_-_72px)]">
      <h1 className="sr-only">{CANAUX.coordination.nom}</h1>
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
        gesteInitial={estGeste(geste) ? geste : undefined}
        inscrites={inscrites}
      />
    </div>
  );
}
