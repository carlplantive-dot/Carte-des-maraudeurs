import type { Metadata } from "next";
import ChargeurCarte from "@/components/carte/ChargeurCarte";
import { commerces } from "@/data/commerces";
import { getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { estLieuVariable } from "@/lib/zone";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "La carte des initiatives",
  description:
    "Maraudes, repas, vestiaires, accueils, paroisses et commerces solidaires du Châtelet, des Halles, du Marais et des îles, sur une seule carte.",
};

export default async function PageCarte() {
  const { actions, source } = await getActionsCoeur();
  const donnees = {
    actions: actions.map((action) => ({ action, surLaCarte: !estLieuVariable(action) })),
    paroisses: paroissesAvecActions(actions).map(({ actionsLiees, ...p }) => ({ ...p, actionsLiees: actionsLiees.map((a) => a.id) })),
    commerces,
    source,
  };
  return (
    <>
      <h1 className="sr-only">La carte des initiatives solidaires du cœur de Paris</h1>
      <ChargeurCarte donnees={donnees} />
    </>
  );
}
