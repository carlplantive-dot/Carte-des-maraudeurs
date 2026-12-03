import { DISPONIBILITES, ENVIES, RYTHMES } from "@/data/engagement";
import { choix, erreur, estRobot, json, liste, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { getAction } from "@/lib/initiatives";
import { COLLECTIONS, store } from "@/lib/store";
import { DisponibiliteEngagement, Engagement, EnvieEngagement, RythmeEngagement } from "@/types/communaute";

export const dynamic = "force-dynamic";

/** Questionnaire « S’engager » : les réponses ne sont lues que par l’équipe (/admin). */
export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if (await limiteDepassee(request, "engagement-jour", 6, 86_400)) {
      return erreur("Vos réponses ont bien été reçues : merci !", 429);
    }
    const email = texte(corps.email, { nom: "votre e-mail", max: 120 });
    const telephone = texte(corps.telephone, { nom: "votre téléphone", max: 30 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erreur("Cette adresse e-mail semble incorrecte.");

    const idAction = Number(corps.actionId);
    const action = Number.isInteger(idAction) && idAction > 0 ? await getAction(idAction) : undefined;

    const engagement: Engagement = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      prenom: texte(corps.prenom, { nom: "votre prénom", requis: true, min: 2, max: 40 })!,
      email,
      telephone,
      envies: liste(corps.envies, Object.keys(ENVIES) as EnvieEngagement[], "au moins une envie"),
      disponibilites: liste(corps.disponibilites, Object.keys(DISPONIBILITES) as DisponibiliteEngagement[], "au moins une disponibilité"),
      rythme: choix(corps.rythme, Object.keys(RYTHMES) as RythmeEngagement[], "un rythme"),
      dejaBenevole: corps.dejaBenevole === true,
      message: texte(corps.message, { nom: "votre message", max: 600, multiligne: true }),
      actionId: action?.id,
      actionNom: action?.nom,
      association: action?.association,
    };
    await store.ajouter(COLLECTIONS.engagements, engagement, 5000);
    return json({ ok: true }, 201);
  });
}
