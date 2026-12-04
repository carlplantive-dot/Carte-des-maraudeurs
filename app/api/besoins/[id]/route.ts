import { concernePersonne } from "@/data/besoins";
import { choix, erreur, estMaraude, json, lireCorps, limiteDepassee, texte, traiter } from "@/lib/api";
import { versionPublique } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { Besoin } from "@/types/communaute";

export const dynamic = "force-dynamic";

/** Prendre en charge, marquer résolu ou rouvrir un besoin. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return traiter(async () => {
    const { id } = await params;
    const corps = await lireCorps(request);
    if (await limiteDepassee(request, "besoin-statut", 30, 3600)) {
      return erreur("Trop de modifications : merci de patienter un peu.", 429);
    }
    const action = choix(corps.action, ["prendre", "resoudre", "rouvrir"] as const, "une action");
    const par = texte(corps.par, { nom: "votre nom ou celui de votre structure", max: 60 });

    // Les signalements de personnes ne se gèrent que depuis l'espace des maraudes.
    const actuel = await store.lire<Besoin>(COLLECTIONS.besoins, id);
    if (!actuel || actuel.masque) return erreur("Ce besoin n’existe plus.", 404);
    const maraude = estMaraude(request);
    if (concernePersonne(actuel) && !maraude) return erreur("Réservé aux maraudes.", 403);

    const maj = await store.modifier<Besoin>(COLLECTIONS.besoins, id, (b) => ({
      ...b,
      statut: action === "prendre" ? "pris-en-charge" : action === "resoudre" ? "resolu" : "nouveau",
      priseEnChargePar: action === "rouvrir" ? undefined : par ?? b.priseEnChargePar,
      majLe: new Date().toISOString(),
    }));
    if (!maj || maj.masque) return erreur("Ce besoin n’existe plus.", 404);
    return json({ besoin: maraude ? maj : versionPublique(maj) });
  });
}
