import { choix, erreur, ErreurSaisie, estRobot, json, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { listerMaraudesInscrites } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { couleurLibre, groupesValides, HEURE_VALIDE, soiree } from "@/data/maraudesInscrites";
import type { ChangementSoir, MaraudeInscrite } from "@/types/communaute";

export const dynamic = "force-dynamic";

/**
 * Les maraudes inscrites, avec leurs groupes et leurs trajets habituels.
 * Ouvert à tous comme le reste de la Coordination (choix du 2026-12-06) :
 * chaque changement garde le prénom de qui l'a fait.
 */

export async function GET(request: Request) {
  return traiter(async () => {
    const connue = new URL(request.url).searchParams.get("v");
    const version = await store.version(COLLECTIONS.maraudesInscrites);
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    return json(await listerMaraudesInscrites());
  });
}

function heure(valeur: unknown, nom: string, requis: boolean): string | undefined {
  if ((valeur === undefined || valeur === "" || valeur === null) && !requis) return undefined;
  if (typeof valeur !== "string" || !HEURE_VALIDE.test(valeur)) throw new ErreurSaisie(`Merci d’indiquer ${nom}.`);
  return valeur;
}

function jours(valeur: unknown): number[] {
  if (!Array.isArray(valeur)) return [];
  return [...new Set(valeur.filter((j): j is number => Number.isInteger(j) && j >= 0 && j <= 6))].sort();
}

function groupes(valeur: unknown) {
  const g = groupesValides(valeur);
  if (!g.length) throw new ErreurSaisie("Touchez au moins un lieu sur la carte pour le trajet du groupe.");
  return g;
}

/** Inscrire une maraude. */
export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if ((await limiteDepassee(request, "maraude-minute", 4, 60)) || (await limiteDepassee(request, "maraude-jour", 20, 86_400))) {
      return erreur("Beaucoup d’inscriptions d’un coup : merci de patienter un peu.", 429);
    }
    const j = jours(corps.jours);
    const uneFois = corps.uneFois === true || !j.length;
    const existantes = await store.lister<MaraudeInscrite>(COLLECTIONS.maraudesInscrites, 300);
    const maraude: MaraudeInscrite = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      nom: texte(corps.nom, { nom: "le nom de la maraude", requis: true, min: 2, max: 60 })!,
      couleur: couleurLibre(existantes),
      jours: uneFois ? [] : j,
      date: uneFois ? soiree().date : undefined,
      depart: heure(corps.depart, "l’heure de départ", true)!,
      fin: heure(corps.fin, "l’heure de fin", false),
      rendezVous: texte(corps.rendezVous, { nom: "le point de rendez-vous", max: 80 }),
      groupes: groupes(corps.groupes),
      par: texte(corps.par, { nom: "votre prénom", requis: true, min: 2, max: 40 })!,
    };
    await store.ajouter(COLLECTIONS.maraudesInscrites, maraude, 300);
    return json({ maraude }, 201);
  });
}

/**
 * Modifier une maraude :
 * - `portee: "toujours"` : ses jours, heures, rendez-vous, groupes habituels ;
 * - `portee: "soir"` : seulement ce soir (trajets, départ, ou « pas de maraude ») ;
 * - `portee: "retablir"` : ce soir redevient comme d'habitude ;
 * - `portee: "retirer"` : la maraude n'apparaît plus.
 */
export async function PATCH(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (await limiteDepassee(request, "maraude-maj", 20, 60)) return erreur("Beaucoup de changements d’un coup : merci de patienter un peu.", 429);
    const id = texte(corps.id, { nom: "la maraude", requis: true, max: 40 })!;
    const portee = choix(corps.portee, ["toujours", "soir", "retablir", "retirer"] as const, "ce qui change");
    const par = texte(corps.par, { nom: "votre prénom", requis: true, min: 2, max: 40 })!;
    const majLe = new Date().toISOString();
    const { date } = soiree();

    let maj: Partial<MaraudeInscrite> = {};
    let changement: ChangementSoir | null | undefined;
    if (portee === "toujours") {
      const j = jours(corps.jours);
      maj = {
        nom: texte(corps.nom, { nom: "le nom de la maraude", requis: true, min: 2, max: 60 })!,
        jours: j,
        date: j.length ? undefined : date,
        depart: heure(corps.depart, "l’heure de départ", true)!,
        fin: heure(corps.fin, "l’heure de fin", false),
        rendezVous: texte(corps.rendezVous, { nom: "le point de rendez-vous", max: 80 }),
        groupes: groupes(corps.groupes),
      };
    } else if (portee === "soir") {
      changement =
        corps.annulee === true
          ? { annulee: true, par, majLe }
          : { groupes: groupes(corps.groupes), depart: heure(corps.depart, "l’heure de départ", false), par, majLe };
    } else if (portee === "retablir") {
      changement = null;
    } else {
      maj = { masque: true };
    }

    const resultat = await store.modifier<MaraudeInscrite>(COLLECTIONS.maraudesInscrites, id, (m) => {
      const suivant: MaraudeInscrite = { ...m, ...maj, par, majLe };
      if (changement !== undefined) {
        // On ne garde que les changements des soirées à venir.
        const gardes = Object.fromEntries(Object.entries(m.changements ?? {}).filter(([d]) => d >= date && d !== date));
        suivant.changements = changement ? { ...gardes, [date]: changement } : gardes;
      }
      return suivant;
    });
    if (!resultat || (resultat.masque && portee !== "retirer")) return erreur("Cette maraude n’existe plus.", 404);
    return json({ maraude: resultat });
  });
}
