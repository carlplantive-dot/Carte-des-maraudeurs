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

/** Les plages d'ouverture d'un jour, en minutes : [[540, 720], [840, 1020]]. */
export function plagesDuJour(maraude: Maraude, jour: Jour): [number, number][] {
  const texte = maraude.plages?.[jour];
  if (!texte) return [];
  return texte
    .split(",")
    .map((p) => p.trim().split("-"))
    .filter((p) => p.length === 2)
    .map(([d, f]) => [enMinutes(d), enMinutes(f)] as [number, number]);
}

/** « 9h – 12h30, 14h – 17h » */
export function libellePlages(maraude: Maraude, jour: Jour): string | null {
  const texte = maraude.plages?.[jour];
  if (!texte) return null;
  return texte
    .split(",")
    .map((p) => p.trim().split("-").map((h) => formatHeure(h)).join(" – "))
    .join(", ");
}

/** Le lieu est-il fermé temporairement à cette date ? */
export function estFermeTemporairement(maraude: Maraude, instant: InstantParis = instantParis()): boolean {
  if (!maraude.fermeture) return false;
  const iso = `${instant.annee}-${String(instant.mois).padStart(2, "0")}-${String(instant.quantieme).padStart(2, "0")}`;
  return iso >= maraude.fermeture.du && iso <= maraude.fermeture.au;
}

export function isEnCours(maraude: Maraude, instant: InstantParis = instantParis()): boolean {
  if (maraude.plages) {
    if (estFermeTemporairement(maraude, instant) || !isEnSaison(maraude, instant.mois)) return false;
    return plagesDuJour(maraude, instant.jour).some(([d, f]) => instant.minutes >= d && instant.minutes < f);
  }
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
  if (maraude.plages) {
    if (estFermeTemporairement(maraude, instant)) return false;
    return plagesDuJour(maraude, instant.jour).some(([d]) => d > instant.minutes && d - instant.minutes <= delai);
  }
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
  if (maraude.plages) {
    // Horaires jour par jour : les mêmes partout, ou l'amplitude de la semaine.
    const jours = JOURS.filter((j) => maraude.plages?.[j]);
    const libelles = new Set(jours.map((j) => libellePlages(maraude, j)));
    if (libelles.size === 1) return [...libelles][0] ?? maraude.horaire;
    const plages = jours.flatMap((j) => plagesDuJour(maraude, j));
    if (plages.length === 0) return maraude.horaire;
    const debut = Math.min(...plages.map(([d]) => d));
    const fin = Math.max(...plages.map(([, f]) => f));
    const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    return `${formatHeure(hhmm(debut))} – ${formatHeure(hhmm(fin))}, selon les jours`;
  }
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

/** « 18h », « 13h30 », à partir des minutes écoulées depuis minuit. */
export function heureDepuisMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h}h${m ? String(m).padStart(2, "0") : ""}`;
}

export interface EtatOuverture {
  etat: "ouvert" | "bientot" | "ferme" | "ferme-temporairement";
  libelle: string;
}

/**
 * La pastille d'état d'une fiche : « Ouvert maintenant · jusqu'à 18h »,
 * « Fermé · ouvre demain à 10h »… Les lieux à horaires jour par jour disent
 * toujours leur état ; les maraudes seulement quand elles sont en cours ou proches.
 */
export function etatOuverture(maraude: Maraude, instant: InstantParis = instantParis()): EtatOuverture | null {
  if (maraude.plages) {
    if (estFermeTemporairement(maraude, instant)) return { etat: "ferme-temporairement", libelle: "Fermé temporairement" };
    if (!isEnSaison(maraude, instant.mois)) return null;
    const maintenant = instant.minutes;
    const aujourdhui = plagesDuJour(maraude, instant.jour);
    const enCours = aujourdhui.find(([d, f]) => maintenant >= d && maintenant < f);
    if (enCours) return { etat: "ouvert", libelle: `Ouvert maintenant · jusqu’à ${heureDepuisMinutes(enCours[1])}` };
    const suivante = aujourdhui.find(([d]) => d > maintenant);
    if (suivante) {
      return suivante[0] - maintenant <= 120
        ? { etat: "bientot", libelle: `Ouvre bientôt · à ${heureDepuisMinutes(suivante[0])}` }
        : { etat: "ferme", libelle: `Fermé · ouvre à ${heureDepuisMinutes(suivante[0])}` };
    }
    const idx = JOURS.indexOf(instant.jour);
    for (let i = 1; i <= 7; i++) {
      const jour = JOURS[(idx + i) % 7];
      const premiere = plagesDuJour(maraude, jour)[0];
      if (premiere) {
        const quand = i === 1 ? "demain" : jour.toLowerCase();
        return { etat: "ferme", libelle: `Fermé · ouvre ${quand} à ${heureDepuisMinutes(premiere[0])}` };
      }
    }
    return { etat: "ferme", libelle: "Fermé" };
  }
  if (isEnCours(maraude, instant)) {
    return { etat: "ouvert", libelle: maraude.horaire_fin ? `En cours · jusqu’à ${formatHeure(maraude.horaire_fin)}` : "En cours" };
  }
  if (commenceBientot(maraude, instant)) {
    return { etat: "bientot", libelle: `Commence bientôt · à ${formatHeure(maraude.horaire_debut)}` };
  }
  return null;
}
