import { COULEURS_EQUIPES, ZONES, ZoneId, zonesConnues } from "@/data/zones";
import { LIEU, LIEUX_CLES, type LieuCle, lieuxConnus } from "@/data/lieux";
import { Message, SorteInfo, TypeMessage } from "@/types/communaute";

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

// ── Veille Paris Centre : le Fil, ses familles et ses phrases toutes faites ──

/**
 * Ce qui remonte des maraudes, par famille. Présence, passage et suivi sont
 * rangés en « info » (champ `sorte`) pour que Cœur de Paris, qui lit le même
 * fil, les affiche sans les connaître. Urgence et bilan : anciens messages.
 */
export type GenreFil = "presence" | "besoin" | "passage" | "suivi" | "distribuer" | "info" | "urgence" | "bilan";

/** Les filtres du Fil, dans l'ordre. */
export const ORDRE_GENRES: GenreFil[] = ["presence", "besoin", "passage", "suivi", "distribuer", "info"];

export const GENRES_FIL: Record<GenreFil, { libelle: string; couleur: string; fond: string }> = {
  presence: { libelle: "Présence", couleur: "#24577E", fond: "#E5EEF6" },
  besoin: { libelle: "Besoin", couleur: "#5F4683", fond: "#EFE9F6" },
  passage: { libelle: "Passage", couleur: "#2E7A4E", fond: "#E3F1E8" },
  suivi: { libelle: "Suivi", couleur: "#B4232B", fond: "#FBE4E4" },
  distribuer: { libelle: "À donner", couleur: "#7A5209", fond: "#FBE9C2" },
  info: { libelle: "Message", couleur: "#4A4F57", fond: "#ECEDEF" },
  urgence: { libelle: "Urgence", couleur: "#B4232B", fond: "#FBE4E4" },
  bilan: { libelle: "Bilan", couleur: "#2E7A4E", fond: "#E3F1E8" },
};

/** La famille d'un message du fil (les itinéraires n'en ont pas : ils vont sur la carte). */
export function genreDe(m: Message): GenreFil | null {
  if (!m.type || m.type === "trajet") return null;
  if (m.type === "info" && m.sorte) return m.sorte === "revoir" ? "suivi" : m.sorte;
  return m.type;
}

/** Ce qu'on peut demander ou donner, à cocher. */
export const CHOSES = ["Duvets", "Couvertures", "Vêtements chauds", "Chaussettes", "Repas", "Boissons chaudes", "Hygiène", "Protections", "Matériel bébé"];

/** Une phrase toute faite du Fil : ce qu'elle devient une fois envoyée. */
export interface Phrase {
  id: string;
  famille: Exclude<GenreFil, "info" | "urgence" | "bilan">;
  /** Le texte proposé ; « … » se remplit avec les choses cochées. */
  texte: string;
  /** Il faut cocher ce qui manque, ou ce qui reste. */
  choses?: boolean;
  type: TypeMessage;
  sorte?: SorteInfo;
}

export const PHRASES: Phrase[] = [
  { id: "beaucoup", famille: "presence", texte: "Beaucoup de personnes à rencontrer ici", type: "info", sorte: "presence" },
  { id: "rencontrees", famille: "presence", texte: "Personnes rencontrées ici ce soir", type: "info", sorte: "presence" },
  { id: "nouvelles", famille: "presence", texte: "Nouvelles personnes ici, à revoir", type: "info", sorte: "revoir" },
  { id: "besoin", famille: "besoin", texte: "Besoin de … ici", choses: true, type: "besoin" },
  { id: "non-couvert", famille: "besoin", texte: "Besoin non couvert : une équipe peut-elle passer ?", type: "besoin" },
  { id: "couvert", famille: "passage", texte: "Lieu couvert ce soir, inutile de repasser", type: "info", sorte: "passage" },
  { id: "personne", famille: "passage", texte: "Personne n’est passé ici ce soir", type: "info", sorte: "passage" },
  { id: "demain", famille: "passage", texte: "Nous repassons demain ici", type: "info", sorte: "passage" },
  { id: "signale-115", famille: "suivi", texte: "Situation inquiétante signalée au 115", type: "info", sorte: "suivi" },
  { id: "isolee", famille: "suivi", texte: "Personne isolée à revoir ici", type: "info", sorte: "revoir" },
  { id: "pris", famille: "suivi", texte: "Besoin pris en charge, merci", type: "info", sorte: "suivi" },
  { id: "donner", famille: "distribuer", texte: "Il nous reste à donner : …", choses: true, type: "distribuer" },
];

/** « Besoin de duvets, chaussettes ici » */
export function textePhrase(p: Phrase, choses: string[]): string {
  if (!p.choses) return p.texte;
  const liste = choses.map((c, i) => (i === 0 && p.id === "donner" ? c : c.toLowerCase())).join(", ");
  return p.texte.replace("…", liste || "…");
}

/** Durées du Fil : le soir et les deux jours d'après ; les « à revoir » une semaine. */
export const DUREE_FIL_H = 48;
export const DUREE_A_REVOIR_J = 7;

/** Encore visible dans le Fil ? */
export function visibleDansLeFil(m: Message, maintenant: number): boolean {
  const age = maintenant - Date.parse(m.creeLe);
  return age < (m.sorte === "revoir" ? DUREE_A_REVOIR_J * 86_400_000 : DUREE_FIL_H * 3_600_000);
}

// Les mots à majuscule qui ne sont pas des prénoms : lieux, structures, sigles.
const MOTS_CONNUS = new Set(
  [
    "Paris", "Samu", "Social", "Croix", "Rouge", "Forum", "Halles", "Canopée", "Châtelet", "Louvre", "Rivoli", "Seine", "Notre", "Dame", "Saint", "Sainte",
    "Eustache", "Michel", "Jacques", "Paul", "Merri", "Merry", "Pompidou", "Beaubourg", "Hôtel", "Ville", "Innocents", "Pont", "Neuf", "Samaritaine", "Tour", "Gare",
    "Piscine", "Berlioz", "Suzanne", "Lescot", "Sébastopol", "Marais", "Cité", "Louis", "Agora", "Emmaüs", "Aurore", "Chorba", "Chemin", "Egidio", "Sant",
    "Benoît", "Labre", "Maraude", "Maraudes", "Restos", "Cœur", "Coeur", "Secours", "Catholique", "Populaire", "Armée", "Salut", "Noël", "Merci", "Bonsoir",
    "Bonjour", "Rien", "Personne", "Besoin", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche", "Veille", "Centre", "Place", "Parvis",
    "Fontaine", "Métro", "Porte", "Rue", "Quai", "Pierre", "Lescaut", "Arcades", "Rambuteau", "Turbigo", "Renard", "Verrerie", "Lombards",
    "Baudoyer", "Arcole", "Bastille", "Magenta", "Bichat", "Halle", "Saint-Michel", "Saint-Paul", "Saint-Eustache", "Saint-Jacques", "Saint-Merry",
  ].map((m) => m.toLowerCase())
);

/**
 * Ce qui, dans un texte libre, pourrait faire reconnaître quelqu'un : un mot à
 * majuscule qui ressemble à un prénom, un numéro de téléphone, une adresse,
 * un âge. Un avertissement, pas une interdiction : la personne relit.
 */
export function alertesConfidentialite(texte: string): string[] {
  const alertes: string[] = [];
  const prenoms = new Set<string>();
  // Dans chaque phrase, les mots à majuscule après le premier.
  for (const phrase of texte.split(/[.!?…:;\n]+/)) {
    const mots = phrase.trim().split(/[\s,()«»"]+/).slice(1);
    for (const brut of mots) {
      const mot = brut.replace(/['’].*$/, "");
      if (/^[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ][a-zàâäéèêëîïôöùûüç-]{2,}$/.test(mot) && !MOTS_CONNUS.has(mot.toLowerCase())) prenoms.add(mot);
    }
  }
  if (prenoms.size) alertes.push(`${[...prenoms].map((p) => `« ${p} »`).join(", ")} ${prenoms.size > 1 ? "ressemblent" : "ressemble"} à un prénom ou à un nom.`);
  if (/(?:\+33|\b0)[1-9](?:[ .-]?\d{2}){4}\b/.test(texte)) alertes.push("Il y a un numéro de téléphone.");
  if (/\b\d{1,3}\s*(?:bis|ter)?\s*,?\s*(?:rue|bd|boulevard|avenue|av\.?|place|quai|impasse|passage|allée)\b/i.test(texte)) alertes.push("Il y a une adresse.");
  if (/\b\d{1,2}\s*ans\b/i.test(texte)) alertes.push("Il y a un âge.");
  return alertes;
}
