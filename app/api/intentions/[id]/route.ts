import { erreur, json, limiteDepassee, traiter } from "@/lib/api";
import { COLLECTIONS, store } from "@/lib/store";
import { Intention } from "@/types/communaute";

export const dynamic = "force-dynamic";

/** « Je prie pour cette intention » : une fois par visiteur et par intention. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return traiter(async () => {
    const { id } = await params;
    const intention = await store.lire<Intention>(COLLECTIONS.intentions, id);
    if (!intention || intention.masque || intention.visibilite !== "publique") return erreur("Intention introuvable.", 404);
    if (await limiteDepassee(request, "prieres-heure", 120, 3600)) return erreur("Merci, votre prière est bien comptée.", 429);
    if (await limiteDepassee(request, `priere-${id}`, 1, 86_400 * 30)) {
      const actuel = await store.lireChamps(COLLECTIONS.intentions, "prieres", [id]);
      return json({ prieres: actuel[id] ?? 0, dejaCompte: true });
    }
    const prieres = await store.incrementerChamp(COLLECTIONS.intentions, "prieres", id);
    return json({ prieres });
  });
}
