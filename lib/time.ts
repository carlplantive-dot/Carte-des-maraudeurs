import { Jour, Maraude } from "@/types/maraude";

export type MomentJournee = "Jour" | "Soir" | "Nuit";

export const JOURS: Jour[] = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

const JOUR_PAR_NOM_ANGLAIS: Record<string, Jour> = {
  Monday: "Lundi",
  Tuesday: "Mardi",
  Wednesday: "Mercredi",
  Thursday: "Jeudi",
  Friday: "Vendredi",
  Saturday: "Samedi",
  Sunday: "Dimanche",
};

export interface InstantParis {
  jour: Jour;
  /** Jour précédent (utile pour les maraudes qui passent minuit). */
  veille: Jour;
  /** Minutes écoulées depuis minuit, heure de Paris. */
  minutes: number;
  /** Mois 1–12, heure de Paris. */
  mois: number;
  /** Jour du mois 1–31. */
  quantieme: number;
  annee: number;
}

const formatParis = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Paris",
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
  month: "numeric",
  day: "numeric",
  year: "numeric",
  hourCycle: "h23",
});

/**
 * L'heure qu'il est à Paris, quel que soit le fuseau du serveur ou du
 * navigateur : les horaires des maraudes sont toujours exprimés à l'heure de Paris.
 */
export function instantParis(date: Date = new Date()): InstantParis {
  const parts = Object.fromEntries(formatParis.formatToParts(date).map((p) => [p.type, p.value]));
  const jour = JOUR_PAR_NOM_ANGLAIS[parts.weekday] ?? "Lundi";
  const idx = JOURS.indexOf(jour);
  return {
    jour,
    veille: JOURS[(idx + 6) % 7],
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    mois: Number(parts.month),
    quantieme: Number(parts.day),
    annee: Number(parts.year),
  };
}

function enMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Retourne null si l'heure de début est inconnue. */
export function getMomentJournee(maraude: Maraude): MomentJournee | null {
  if (!maraude.horaire_debut) return null;
  const h = parseInt(maraude.horaire_debut.split(":")[0], 10);
  if (h >= 6 && h < 18) return "Jour";
  if (h >= 18 && h < 21) return "Soir";
  return "Nuit";
}

export function isEnSaison(maraude: Maraude, mois: number): boolean {
  if (!maraude.periode) return true;
  const { mois_debut, mois_fin } = maraude.periode;
  if (mois_fin >= mois_debut) return mois >= mois_debut && mois <= mois_fin;
  // Période à cheval sur deux années (ex. novembre → mars)
  return mois >= mois_debut || mois <= mois_fin;
}

/** L'action a-t-elle lieu ce jour-là (jour de la semaine et saison) ? */
export function aLieuLe(maraude: Maraude, jour: Jour, mois: number): boolean {
  return maraude.jours.includes(jour) && isEnSaison(maraude, mois);
}

export function isEnCours(maraude: Maraude, instant: InstantParis = instantParis()): boolean {
  if (!maraude.horaire_debut) return false;
  if (!isEnSaison(maraude, instant.mois)) return false;
  const debut = enMinutes(maraude.horaire_debut);
  const maintenant = instant.minutes;

  if (!maraude.horaire_fin) {
    return maraude.jours.includes(instant.jour) && maintenant >= debut && maintenant <= debut + 120;
  }
  const fin = enMinutes(maraude.horaire_fin);
  if (fin > debut) {
    return maraude.jours.includes(instant.jour) && maintenant >= debut && maintenant <= fin;
  }
  // Passage de minuit : le soir appartient au jour J, la fin de nuit au jour J+1.
  const soir = maraude.jours.includes(instant.jour) && maintenant >= debut;
  const finDeNuit = maraude.jours.includes(instant.veille) && maintenant <= fin;
  return soir || finDeNuit;
}

/** L'action commence-t-elle dans les `delai` prochaines minutes ? */
export function commenceBientot(maraude: Maraude, instant: InstantParis = instantParis(), delai = 120): boolean {
  if (!maraude.horaire_debut || !aLieuLe(maraude, instant.jour, instant.mois)) return false;
  const debut = enMinutes(maraude.horaire_debut);
  return debut > instant.minutes && debut - instant.minutes <= delai;
}

/** Tri par heure de début ; les horaires inconnus en dernier. */
export function compareHoraire(a: Maraude, b: Maraude): number {
  const ha = a.horaire_debut ? enMinutes(a.horaire_debut) : 24 * 60 + 1;
  const hb = b.horaire_debut ? enMinutes(b.horaire_debut) : 24 * 60 + 1;
  return ha - hb || a.nom.localeCompare(b.nom, "fr");
}

/** « 20h », « 19h45 » */
export function formatHeure(hhmm?: string): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":");
  return `${Number(h)}h${m && m !== "00" ? m : ""}`;
}

/** Plage horaire lisible à partir des champs structurés, sinon le texte libre. */
export function plageHoraire(maraude: Maraude): string {
  if (maraude.horaire_debut && maraude.horaire_fin) {
    return `${formatHeure(maraude.horaire_debut)} – ${formatHeure(maraude.horaire_fin)}`;
  }
  if (maraude.horaire_debut) return `Dès ${formatHeure(maraude.horaire_debut)}`;
  return maraude.horaire;
}

export const NOMS_MOIS = [
  "",
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** « de novembre à mars » */
export function libellePeriode(maraude: Maraude): string | null {
  if (!maraude.periode) return null;
  const debut = NOMS_MOIS[maraude.periode.mois_debut];
  // Élision devant une voyelle : « d’avril », « d’août », « d’octobre ».
  const de = /^[aeiouâéèêîôûy]/i.test(debut) ? "d’" : "de ";
  return `${de}${debut} à ${NOMS_MOIS[maraude.periode.mois_fin]}`;
}

/** Hiver solidaire : de novembre à février. */
export function estEnHiver(mois: number): boolean {
  return mois >= 11 || mois <= 2;
}

const ABREGES: Record<Jour, string> = {
  Lundi: "lun.",
  Mardi: "mar.",
  Mercredi: "mer.",
  Jeudi: "jeu.",
  Vendredi: "ven.",
  Samedi: "sam.",
  Dimanche: "dim.",
};

/** « Tous les jours », « Du lundi au vendredi », « Le mardi », « lun., mer., ven. » */
export function resumeJours(jours: Jour[]): string {
  const tries = JOURS.filter((j) => jours.includes(j));
  if (tries.length === 7) return "Tous les jours";
  if (tries.length === 0) return "Jours variables";
  if (tries.length === 5 && !tries.includes("Samedi") && !tries.includes("Dimanche")) return "Du lundi au vendredi";
  if (tries.length === 6 && !tries.includes("Dimanche")) return "Du lundi au samedi";
  if (tries.length === 2 && tries.includes("Samedi") && tries.includes("Dimanche")) return "Le week-end";
  if (tries.length === 1) return `Le ${tries[0].toLowerCase()}`;
  return tries.map((j) => ABREGES[j]).join(" ");
}
