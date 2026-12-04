import { after } from "next/server";
import { TYPES_BESOIN, POUR_QUI, concernePersonne } from "@/data/besoins";
import { alerterNouveauBesoin } from "@/lib/alertes";
import { choix, coordonnee, estRobot, erreur, json, liste, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { listerBesoinsPublics, versionPublique } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { Besoin, PourQui, TypeBesoin } from "@/types/communaute";

export const dynamic = "force-dynamic";

const TYPES = Object.keys(TYPES_BESOIN) as TypeBesoin[];
const POUR = Object.keys(POUR_QUI) as PourQui[];

export async function GET(request: Request) {
  return traiter(async () => {
    const connue = new URL(request.url).searchParams.get("v");
    const version = await store.version(COLLECTIONS.besoins);
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    return json(await listerBesoinsPublics());
  });
}

/** Arrondi à ~100 m : on situe un besoin, jamais précisément une personne. */
function arrondir(n: number | undefined) {
  return n === undefined ? undefined : Math.round(n * 1000) / 1000;
}

export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if ((await limiteDepassee(request, "besoin-heure", 6, 3600)) || (await limiteDepassee(request, "besoin-jour", 20, 86_400))) {
      return erreur("Vous avez déjà signalé plusieurs besoins : merci de patienter un peu.", 429);
    }

    const lat = coordonnee(corps.lat, 48.8, 48.92);
    const lng = coordonnee(corps.lng, 2.22, 2.47);
    const personnes = Number(corps.personnes);

    const besoin: Besoin = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      types: liste(corps.types, TYPES, "au moins un type de besoin"),
      pourQui: choix(corps.pourQui, POUR, "pour qui est ce besoin"),
      lieu: texte(corps.lieu, { nom: "le lieu", requis: true, min: 3, max: 140 })!,
      lat: lat !== undefined && lng !== undefined ? arrondir(lat) : undefined,
      lng: lat !== undefined && lng !== undefined ? arrondir(lng) : undefined,
      description: texte(corps.description, { nom: "la description", requis: true, min: 5, max: 600, multiligne: true })!,
      personnes: Number.isInteger(personnes) && personnes > 0 && personnes < 100 ? personnes : undefined,
      urgence: choix(corps.urgence, ["aujourdhui", "cette-semaine"] as const, "l’échéance", "aujourdhui"),
      statut: "nouveau",
      contactPrive: texte(corps.contact, { nom: "votre contact", max: 120 }),
    };
    await store.ajouter(COLLECTIONS.besoins, besoin, 500);
    if (concernePersonne(besoin)) {
      // Jamais renvoyé au public : il part vers l'espace et les alertes des maraudes.
      after(() => alerterNouveauBesoin(besoin));
      return json({ transmis: true }, 201);
    }
    return json({ besoin: versionPublique(besoin) }, 201);
  });
}
