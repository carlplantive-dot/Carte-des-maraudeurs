import { NOEL, dateNoelEnLettres, joursAvantNoel, prochainNoel } from "@/data/noel";
import { InstantParis } from "@/lib/time";

/**
 * Les événements du cœur de Paris.
 *
 * Le Noël des sans-abris revient chaque année (voir `data/noel.ts`). Pour
 * annoncer un autre rendez-vous, ajoutez-le à `AUTRES_EVENEMENTS` : il
 * apparaît sur la page Événements, et sur l'accueil s'il est le prochain.
 */
export interface Evenement {
  id: string;
  titre: string;
  /** Date du rendez-vous, AAAA-MM-JJ (heure de Paris). */
  date: string;
  /** « de 11h30 à 19h » */
  horaires?: string;
  lieu: string;
  resume: string;
  /** Page de l'événement (inscription, programme). */
  href: string;
}

export const AUTRES_EVENEMENTS: Evenement[] = [
  // {
  //   id: "galette-2027",
  //   titre: "La galette des rois du quartier",
  //   date: "2027-01-09",
  //   horaires: "de 15h à 17h",
  //   lieu: "Église Saint-Merry",
  //   resume: "Un goûter partagé entre bénévoles, voisins et personnes de la rue.",
  //   href: "/echanges?canal=acteurs",
  // },
];

export interface EvenementAVenir extends Evenement {
  /** « jeudi 24 décembre » */
  dateEnLettres: string;
  /** Jours restants (0 le jour même). */
  dans: number;
  noel?: boolean;
}

function joursEntre(instant: InstantParis, iso: string): number {
  const [a, m, j] = iso.split("-").map(Number);
  return Math.round((Date.UTC(a, m - 1, j, 12) - Date.UTC(instant.annee, instant.mois - 1, instant.quantieme, 12)) / 86_400_000);
}

function enLettres(iso: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, j, 12))
  );
}

/** Les événements d'aujourd'hui et à venir, le plus proche d'abord. */
export function evenementsAVenir(instant: InstantParis): EvenementAVenir[] {
  const { date } = prochainNoel(instant.annee, instant.mois, instant.quantieme);
  const noel: EvenementAVenir = {
    id: "noel",
    titre: NOEL.titre,
    date: date.toISOString().slice(0, 10),
    horaires: NOEL.horaires,
    lieu: NOEL.lieu,
    resume: "Un repas de fête, un vestiaire chaud, des soins, des cadeaux et des chants : une journée pour que chacun soit fêté.",
    href: "/noel",
    dateEnLettres: dateNoelEnLettres(date),
    dans: joursAvantNoel(instant.annee, instant.mois, instant.quantieme),
    noel: true,
  };
  const autres = AUTRES_EVENEMENTS.map((e) => ({ ...e, dateEnLettres: enLettres(e.date), dans: joursEntre(instant, e.date) })).filter(
    (e) => e.dans >= 0
  );
  return [noel, ...autres].sort((a, b) => a.dans - b.dans);
}
