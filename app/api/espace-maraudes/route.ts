import { erreur, espaceMaraudesActive, estMaraude, json, lireCorps, liste, nouvelId, texte, traiter } from "@/lib/api";
import { alertesActives } from "@/lib/alertes";
import { listerBesoinsMaraudes } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { JOURS } from "@/lib/time";
import { AbonneAlertes } from "@/types/communaute";

export const dynamic = "force-dynamic";

function nonAutorise() {
  if (!espaceMaraudesActive()) {
    return erreur("L’espace des maraudes n’est pas encore activé : définissez la variable d’environnement CODE_MARAUDES.", 503);
  }
  return erreur("Code d’accès incorrect.", 401);
}

/** Les signalements de personnes, réservés aux maraudes. */
export async function GET(request: Request) {
  return traiter(async () => {
    if (!estMaraude(request)) return nonAutorise();
    const connue = new URL(request.url).searchParams.get("v");
    const { version, besoins } = await listerBesoinsMaraudes();
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    const abonnes = await store.lister<AbonneAlertes>(COLLECTIONS.abonnesAlertes, 500);
    return json({ version, besoins, alertes: alertesActives(), abonnes: abonnes.length });
  });
}

/** Inscrire une équipe aux alertes par e-mail. */
export async function POST(request: Request) {
  return traiter(async () => {
    if (!estMaraude(request)) return nonAutorise();
    const corps = await lireCorps(request);
    const nom = texte(corps.nom, { nom: "le nom de votre maraude", requis: true, min: 2, max: 80 })!;
    const email = texte(corps.email, { nom: "l’e-mail", requis: true, max: 120 })!.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erreur("Cette adresse e-mail ne semble pas valide.");
    const jours = liste(corps.jours, JOURS, "au moins un jour de sortie");

    const existants = await store.lister<AbonneAlertes>(COLLECTIONS.abonnesAlertes, 500);
    const deja = existants.find((a) => a.email === email);
    if (deja) {
      await store.modifier<AbonneAlertes>(COLLECTIONS.abonnesAlertes, deja.id, (a) => ({ ...a, nom, jours }));
      return json({ ok: true, maj: true });
    }
    const abonne: AbonneAlertes = { id: nouvelId(), creeLe: new Date().toISOString(), nom, email, jours };
    await store.ajouter(COLLECTIONS.abonnesAlertes, abonne, 500);
    return json({ ok: true }, 201);
  });
}
