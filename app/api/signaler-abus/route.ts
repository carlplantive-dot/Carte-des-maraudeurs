import { CANAUX } from "@/data/canaux";
import { choix, erreur, json, lireCorps, limiteDepassee, SEUIL_MASQUAGE, texte, traiter } from "@/lib/api";
import { COLLECTIONS, store } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Signaler un contenu inapproprié. Au-delà de quelques signalements de
 * visiteurs différents, le contenu est masqué en attendant la modération.
 */
export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    const type = choix(corps.type, ["message", "besoin", "intention"] as const, "le type de contenu");
    const id = texte(corps.id, { nom: "l’identifiant", requis: true, max: 40 })!;
    let col: string = type === "besoin" ? COLLECTIONS.besoins : COLLECTIONS.intentions;
    if (type === "message") {
      const canal = texte(corps.canal, { nom: "le canal", requis: true, max: 20 })!;
      if (!Object.hasOwn(CANAUX, canal)) return erreur("Canal inconnu.", 404);
      col = COLLECTIONS.messages(canal);
    }
    if (await limiteDepassee(request, "abus-heure", 20, 3600)) return erreur("Merci, vos signalements ont bien été reçus.", 429);
    if (await limiteDepassee(request, `abus-${col}-${id}`, 1, 86_400 * 30)) return json({ ok: true });

    const existe = await store.lire(col, id);
    if (!existe) return erreur("Contenu introuvable.", 404);
    const n = await store.incrementerChamp(col, "signalements", id);
    if (n >= SEUIL_MASQUAGE) {
      await store.modifier<{ id: string; creeLe: string; masque?: boolean; signalements?: number }>(col, id, (e) => ({
        ...e,
        masque: true,
        signalements: n,
      }));
    }
    return json({ ok: true });
  });
}
