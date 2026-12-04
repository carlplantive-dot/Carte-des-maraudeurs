import { after } from "next/server";
import { MOTIFS_CORRECTION } from "@/data/corrections";
import { choix, erreur, estRobot, json, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { alerterCorrection } from "@/lib/alertes";
import { getAction } from "@/lib/initiatives";
import { COLLECTIONS, store } from "@/lib/store";
import { Correction, MotifCorrection } from "@/types/communaute";

export const dynamic = "force-dynamic";

const MOTIFS = Object.keys(MOTIFS_CORRECTION) as MotifCorrection[];

/** « Signaler une erreur » sur une fiche : la remarque part vers l'équipe. */
export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if ((await limiteDepassee(request, "correction-heure", 10, 3600)) || (await limiteDepassee(request, "correction-jour", 30, 86_400))) {
      return erreur("Vous avez déjà signalé plusieurs erreurs : merci de patienter un peu.", 429);
    }
    const actionId = Number(corps.actionId);
    const action = Number.isInteger(actionId) ? await getAction(actionId) : undefined;
    if (!action) return erreur("Cette fiche n’existe plus.", 404);

    const correction: Correction = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      actionId: action.id,
      fiche: action.nom,
      motif: choix(corps.motif, MOTIFS, "ce qui ne va pas"),
      message: texte(corps.message, { nom: "la précision", max: 600, multiligne: true }),
      contactPrive: texte(corps.contact, { nom: "votre contact", max: 120 }),
    };
    await store.ajouter(COLLECTIONS.corrections, correction, 1000);
    after(() => alerterCorrection(correction));
    return json({ ok: true }, 201);
  });
}
