import { RoleNoel } from "@/types/communaute";

/**
 * Le Noël des sans-abris — rendez-vous de chaque hiver.
 * Date, lieu et programme sont à ajuster ici chaque année.
 */
export const NOEL = {
  titre: "Le Noël des sans-abris",
  /** Jour et mois du rendez-vous (chaque année). */
  jour: 24,
  mois: 12,
  horaires: "de 11h30 à 19h",
  lieu: "Au cœur de Paris, près du Châtelet",
  precisionLieu: "Le lieu exact est communiqué aux bénévoles inscrits et aux associations partenaires, qui y accompagnent les invités.",
  programme: [
    { heure: "11h30", titre: "L’accueil", texte: "Café, chocolat chaud et viennoiseries : chacun est attendu, personne n’est de trop." },
    { heure: "12h30", titre: "Le repas de fête", texte: "Un vrai repas de Noël, servi à table par les bénévoles, cuisiné avec les commerçants du quartier." },
    { heure: "14h", titre: "Le vestiaire chaud", texte: "Manteaux, bonnets, gants, chaussettes et duvets, à choisir librement." },
    { heure: "15h", titre: "Prendre soin", texte: "Coiffure, soins, douches et un moment pour soi, avec des professionnels bénévoles." },
    { heure: "16h30", titre: "Cadeaux & chants", texte: "Remise des cadeaux préparés pour chacun et chants de Noël avec les chorales des paroisses." },
    { heure: "18h", titre: "La veillée", texte: "Un temps de partage avant la nuit de Noël ; pour ceux qui le souhaitent, la messe de la nuit dans les paroisses voisines." },
  ],
  dons: [
    "Bonnets, gants et écharpes",
    "Chaussettes chaudes neuves",
    "Duvets et couvertures",
    "Produits d’hygiène en format voyage",
    "Chocolats et douceurs",
    "Cartes de vœux écrites à la main",
  ],
};

export const ROLES_NOEL: Record<RoleNoel, { libelle: string; detail: string }> = {
  benevole: { libelle: "Je viens aider", detail: "Accueil, service, vestiaire, installation, rangement" },
  don: { libelle: "J’apporte des dons", detail: "Vêtements chauds, hygiène, cadeaux, douceurs" },
  commercant: { libelle: "Je suis commerçant", detail: "Repas, produits, dessert, matériel" },
  paroisse: { libelle: "Je représente une paroisse", detail: "Accueil, veillée, lien avec les fidèles" },
  chorale: { libelle: "Je chante ou je joue", detail: "Chorale, musique, animation" },
};

/** Date du prochain Noël des sans-abris (aujourd'hui inclus), à minuit heure de Paris. */
export function prochainNoel(annee: number, mois: number, quantieme: number): { annee: number; date: Date } {
  const passe = mois > NOEL.mois || (mois === NOEL.mois && quantieme > NOEL.jour);
  const a = passe ? annee + 1 : annee;
  return { annee: a, date: new Date(Date.UTC(a, NOEL.mois - 1, NOEL.jour, 12)) };
}

/** Nombre de jours restants avant le rendez-vous (0 le jour même). */
export function joursAvantNoel(annee: number, mois: number, quantieme: number): number {
  const { date } = prochainNoel(annee, mois, quantieme);
  const aujourdHui = Date.UTC(annee, mois - 1, quantieme, 12);
  return Math.round((date.getTime() - aujourdHui) / 86_400_000);
}

/** Le titre découpé pour ne jamais couper « sans-abris » en fin de ligne. */
export function titreNoelInsecable(): [string, string] {
  const i = NOEL.titre.lastIndexOf(" ");
  return [NOEL.titre.slice(0, i), NOEL.titre.slice(i + 1)];
}

/** « jeudi 24 décembre » */
export function dateNoelEnLettres(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(date);
}

/** « J-21 », « Demain ! », « C'est aujourd'hui ! » */
export function compteARebours(jours: number): string {
  if (jours <= 0) return "C’est aujourd’hui !";
  if (jours === 1) return "C’est demain !";
  return `J-${jours}`;
}
