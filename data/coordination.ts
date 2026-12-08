import { COULEURS_EQUIPES, ZONES, ZoneId, zonesConnues } from "@/data/zones";
import { LIEU, LIEUX_CLES, type LieuCle, lieuxConnus } from "@/data/lieux";
import { Message, TypeMessage } from "@/types/communaute";

/**
 * Canal Maraudes : les cinq sortes de messages de coordination, avec leur
 * couleur et un modèle à compléter.
 */
export interface DefinitionType {
  libelle: string;
  couleur: string;
  fond: string;
  /** Texte proposé dans la zone d'écriture quand on choisit ce type. */
  modele: string;
  placeholder: string;
  /** Reste « à suivre » jusqu'à « Réglé ». */
  suivi: boolean;
  /** Le bouton pour s'en charger (« J'y vais », « Je m'en occupe »). */
  prendre?: string;
  /** « Karim y va », « Sophie s'en occupe » */
  pris?: (prenom: string) => string;
}

export const TYPES_MESSAGE: Record<TypeMessage, DefinitionType> = {
  trajet: {
    libelle: "Itinéraire",
    couleur: "#24577E",
    fond: "#E5EEF6",
    modele: "Départ à …h de …, puis … (secteur).",
    placeholder: "Votre itinéraire : départ, rues, secteur…",
    suivi: false,
  },
  distribuer: {
    libelle: "À distribuer",
    couleur: "#7A5209",
    fond: "#FBE9C2",
    modele: "À prendre : … (combien), au …, avant …h.",
    placeholder: "Ce qu’il y a à prendre, où, jusqu’à quand…",
    suivi: true,
    prendre: "Je prends",
    pris: (p) => `Pris par ${p}`,
  },
  besoin: {
    libelle: "Besoin",
    couleur: "#5F4683",
    fond: "#EFE9F6",
    modele: "Il faut : … (combien), à … (lieu).",
    placeholder: "Ce qui manque, et où…",
    suivi: true,
    prendre: "Je m’en occupe",
    pris: (p) => `${p} s’en occupe`,
  },
  urgence: {
    libelle: "Urgence",
    couleur: "#B4232B",
    fond: "#FBE4E4",
    modele: "Lieu : … · Situation : … · Secours appelés : … · Il faut : …",
    placeholder: "Le lieu précis, ce qui se passe, ce qu’il faut…",
    suivi: true,
    prendre: "J’y vais",
    pris: (p) => `${p} y va`,
  },
  info: {
    libelle: "Info",
    couleur: "#4A4F57",
    fond: "#ECEDEF",
    modele: "",
    placeholder: "Une info utile à toutes les équipes…",
    suivi: false,
  },
};

export const ORDRE_TYPES: TypeMessage[] = ["trajet", "distribuer", "besoin", "urgence", "info"];

/**
 * Fil de la Coordination réservé aux équipes qui ont le code d'équipe ?
 * Pas pour l'instant (choix du 2026-12-06) : tout le monde lit et écrit, sans
 * code. Les signalements de personnes faits par des passants restent aux seules
 * maraudes : le fil en donne le nombre, et leur détail ne s'affiche que sur les
 * téléphones où le code a été saisi (Espace maraudes).
 * Passer à `true` pour réserver le fil et les lieux précis aux équipes.
 */
export const COORDINATION_RESERVEE: boolean = false;

/** Au-delà, un signalement non réglé quitte « À suivre » (il reste dans le fil). */
export const DUREE_A_SUIVRE_H = 36;

/** Les dons, besoins et urgences pas encore réglés : urgences d'abord, puis les plus récents. */
export function aSuivre(messages: Message[], maintenant = Date.now()): Message[] {
  const limite = maintenant - DUREE_A_SUIVRE_H * 3_600_000;
  return messages
    .filter((m) => m.type && TYPES_MESSAGE[m.type].suivi && m.suivi && m.suivi.etat !== "regle" && Date.parse(m.creeLe) >= limite)
    .sort((a, b) => Number(b.type === "urgence") - Number(a.type === "urgence") || b.creeLe.localeCompare(a.creeLe));
}

// ── Ce soir : qui couvre quelles zones, et les repas du jour ─────────────────

/** Une équipe qui a annoncé son itinéraire ce soir. */
export interface EquipeSoir {
  nom: string;
  auteur: string;
  couleur: string;
  zones: ZoneId[];
  /** Les lieux clés annoncés, dans l'ordre (vide : annonce par zones seulement). */
  lieux: string[];
  depart?: string;
  creeLe: string;
  /** Départ à partir de 17 h 30 (ou dans la nuit). */
  soir: boolean;
}

/** Une équipe qui passe à un lieu clé : annoncé tel quel, ou seulement par sa zone. */
export interface PassageLieu {
  equipe: EquipeSoir;
  /** false : l'équipe a annoncé la zone sans préciser ses lieux. */
  precis: boolean;
}

/** Les lieux clés d'une équipe : ceux qu'elle a touchés, plus tous ceux des zones annoncées sans lieu précis. */
export function passagesLieu(equipes: EquipeSoir[], lieu: LieuCle): PassageLieu[] {
  const passages: PassageLieu[] = [];
  for (const e of equipes) {
    if (e.lieux.includes(lieu.id)) passages.push({ equipe: e, precis: true });
    else if (e.zones.includes(lieu.zone) && !e.lieux.some((l) => LIEU[l]?.zone === lieu.zone)) passages.push({ equipe: e, precis: false });
  }
  return passages;
}

/** « Aujourd'hui » : toutes les maraudes annoncées depuis 6 h ; « Ce soir » : celles qui partent à partir de 17 h 30. */
export type Periode = "jour" | "soir";

/** 17 h 30 et après, ou avant 6 h (la nuit qui suit). */
export function heureDuSoir(minutes: number): boolean {
  return minutes >= 17 * 60 + 30 || minutes < 6 * 60;
}

/** La période qui s'ouvre d'elle-même : « Ce soir » à partir de 17 h 30, sinon « Aujourd'hui ». */
export function periodeDuMoment(maintenant = Date.now()): Periode {
  return heureDuSoir(minutesParis(maintenant)) ? "soir" : "jour";
}

/**
 * Les itinéraires annoncés aujourd'hui (depuis 6 h, heure de Paris) : la
 * dernière annonce de chaque équipe pour la journée et pour le soir (une
 * équipe peut faire les deux), et la couleur de chaque zone. `periode` :
 * « soir » ne garde que les départs à partir de 17 h 30.
 */
export function couvertureDuSoir(messages: Message[], maintenant = Date.now(), periode: Periode = "soir") {
  const depuis6h = (minutesParis(maintenant) - 6 * 60 + 24 * 60) % (24 * 60);
  const limite = maintenant - depuis6h * 60_000 - 60_000;
  const parEquipe = new Map<string, EquipeSoir>();
  const couleurEquipe = new Map<string, string>();
  for (const m of messages) {
    const zones = zonesConnues(m.zones);
    if (m.type !== "trajet" || !zones.length || Date.parse(m.creeLe) < limite) continue;
    const depart = m.depart ? minutesDe(m.depart) : minutesParis(Date.parse(m.creeLe));
    const soir = heureDuSoir(depart);
    if (periode === "soir" && !soir) continue;
    const nom = m.organisation || m.auteur;
    const cle = nom.toLowerCase();
    if (!couleurEquipe.has(cle)) couleurEquipe.set(cle, COULEURS_EQUIPES[couleurEquipe.size % COULEURS_EQUIPES.length]);
    parEquipe.set(`${cle}|${soir ? "soir" : "jour"}`, {
      nom,
      auteur: m.auteur,
      couleur: couleurEquipe.get(cle)!,
      zones,
      lieux: lieuxConnus(m.lieux),
      depart: m.depart,
      creeLe: m.creeLe,
      soir,
    });
  }
  // Dans l'ordre des départs (la nuit après le soir).
  const ordre = (e: EquipeSoir) => {
    const t = e.depart ? minutesDe(e.depart) : minutesParis(Date.parse(e.creeLe));
    return t < 6 * 60 ? t + 24 * 60 : t;
  };
  const equipes = [...parEquipe.values()].sort((a, b) => ordre(a) - ordre(b));
  const couleurs: Partial<Record<ZoneId, string>> = {};
  for (const e of equipes) for (const z of e.zones) couleurs[z] = e.couleur;
  const sansPassage = ZONES.filter((z) => !couleurs[z.id]);
  const lieux: Record<string, PassageLieu[]> = {};
  for (const l of LIEUX_CLES) lieux[l.id] = passagesLieu(equipes, l);
  const lieuxSansPassage = LIEUX_CLES.filter((l) => !lieux[l.id].length);
  return { equipes, couleurs, sansPassage, lieux, lieuxSansPassage };
}

/** « 20:30 » → « 20 h 30 », « 20:00 » → « 20 h » */
export function heureCourte(hhmm?: string): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

const minutesDe = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const formatMinutes = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" });

/** Les minutes écoulées depuis minuit, à Paris. */
export function minutesParis(maintenant: number): number {
  return minutesDe(formatMinutes.format(new Date(maintenant)));
}

export type EtatRepas = "fini" | "encours" | "avenir" | "inconnu";

export function etatRepas(r: { debut?: string; fin?: string }, minutes: number): EtatRepas {
  if (!r.debut) return "inconnu";
  const debut = minutesDe(r.debut);
  let fin = r.fin ? minutesDe(r.fin) : debut + 60;
  if (fin <= debut) fin += 24 * 60;
  if (minutes < debut) return "avenir";
  if (minutes < fin) return "encours";
  return "fini";
}

// ── Veille Paris Centre : les sortes de messages du Fil ─────────────────────

/**
 * Ce qui remonte des maraudes. « Passage » et « Bilan » sont rangés en
 * « info » (champ `sorte`) pour que Cœur de Paris, qui lit le même fil, les
 * affiche sans les connaître.
 */
export type GenreFil = "urgence" | "besoin" | "distribuer" | "passage" | "info" | "bilan";

export const ORDRE_GENRES: GenreFil[] = ["urgence", "besoin", "distribuer", "passage", "info", "bilan"];

export const GENRES_FIL: Record<GenreFil, { libelle: string; couleur: string; fond: string; aide: string; placeholder: string }> = {
  urgence: { libelle: "Urgence", couleur: "#B4232B", fond: "#FBE4E4", aide: "Après avoir appelé les secours", placeholder: TYPES_MESSAGE.urgence.placeholder },
  besoin: { libelle: "Besoin", couleur: "#5F4683", fond: "#EFE9F6", aide: "Ce qui manque, et où", placeholder: TYPES_MESSAGE.besoin.placeholder },
  distribuer: { libelle: "À distribuer", couleur: "#7A5209", fond: "#FBE9C2", aide: "Ce que vous avez en trop", placeholder: TYPES_MESSAGE.distribuer.placeholder },
  passage: { libelle: "Passage", couleur: "#24577E", fond: "#E5EEF6", aide: "Passés à un lieu : ce qu’on y a vu", placeholder: "Passés à … : combien de personnes, l’ambiance, la suite…" },
  info: { libelle: "Info", couleur: "#4A4F57", fond: "#ECEDEF", aide: "Lieu fermé, rendez-vous…", placeholder: TYPES_MESSAGE.info.placeholder },
  bilan: { libelle: "Bilan", couleur: "#2E7A4E", fond: "#E3F1E8", aide: "En fin de maraude, pour les équipes suivantes", placeholder: "Combien de personnes rencontrées, où il faudrait passer, ce qui reste à faire…" },
};

/** La sorte d'un message du fil (les itinéraires n'en ont pas : ils vont sur la carte). */
export function genreDe(m: Message): GenreFil | null {
  if (!m.type || m.type === "trajet") return null;
  if (m.type === "info" && m.sorte) return m.sorte;
  return m.type;
}
