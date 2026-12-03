import "server-only";
import { fetchMaraudes } from "@/lib/fetchMaraudes";
import { actionDansLeCoeur } from "@/lib/zone";
import { paroisses, Paroisse } from "@/data/paroisses";
import { Maraude } from "@/types/maraude";

/** Toutes les actions solidaires situées au cœur de Paris. */
export async function getActionsCoeur(): Promise<{ actions: Maraude[]; source: "sheets" | "static" }> {
  const { maraudes, source } = await fetchMaraudes();
  return { actions: maraudes.filter(actionDansLeCoeur), source };
}

export async function getAction(id: number): Promise<Maraude | undefined> {
  const { maraudes } = await fetchMaraudes();
  return maraudes.find((m) => m.id === id);
}

/** Les actions d'une paroisse (par nom d'association ou rattachement explicite). */
export function actionsDeLaParoisse(p: Paroisse, actions: Maraude[]): Maraude[] {
  return actions.filter((a) => p.associations.includes(a.association) || p.actions?.includes(a.id));
}

export function paroissesAvecActions(actions: Maraude[]) {
  return paroisses.map((p) => ({ ...p, actionsLiees: actionsDeLaParoisse(p, actions) }));
}
