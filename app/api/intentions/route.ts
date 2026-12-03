import { choix, erreur, estRobot, json, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { listerIntentionsPubliques } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { Intention } from "@/types/communaute";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return traiter(async () => {
    const connue = new URL(request.url).searchParams.get("v");
    const version = await store.version(COLLECTIONS.intentions);
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    return json(await listerIntentionsPubliques());
  });
}

export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if ((await limiteDepassee(request, "intention-heure", 5, 3600)) || (await limiteDepassee(request, "intention-jour", 15, 86_400))) {
      return erreur("Vous avez déjà confié plusieurs intentions aujourd’hui : elles sont bien reçues.", 429);
    }
    const intention: Intention = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      texte: texte(corps.texte, { nom: "votre intention", requis: true, min: 3, max: 600, multiligne: true })!,
      prenom: texte(corps.prenom, { nom: "votre prénom", max: 40 }),
      visibilite: choix(corps.visibilite, ["publique", "confidentielle"] as const, "la visibilité", "publique"),
      prieres: 0,
    };
    await store.ajouter(COLLECTIONS.intentions, intention, 3000);
    return json({ intention }, 201);
  });
}
