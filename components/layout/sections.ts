import {
  BookUser,
  CalendarClock,
  CalendarHeart,
  Church,
  Flame,
  HandHeart,
  HeartHandshake,
  House,
  Map,
  Megaphone,
  MessagesSquare,
  Search,
  Store,
  type LucideIcon,
} from "lucide-react";

export interface Section {
  href: string;
  /** Libellé court (navigation). */
  titre: string;
  /** Titre long (menu, accueil). */
  long: string;
  description: string;
  icone: LucideIcon;
  /** Autres adresses qui relèvent de cette rubrique (pour l'onglet actif). */
  aussi?: string[];
}

const TROUVER: Section = {
  href: "/aide",
  titre: "Trouver une aide",
  long: "Trouver une aide",
  description: "Deux questions simples, puis les lieux et les maraudes qui répondent au besoin.",
  icone: Search,
};

const HORAIRES: Section = {
  href: "/horaires",
  titre: "Horaires",
  long: "Horaires des maraudes",
  description: "Qui passe où, et quand : le programme de la semaine, jour par jour.",
  icone: CalendarClock,
};

const ECHANGES: Section = {
  href: "/echanges",
  titre: "Échanger",
  long: "Les canaux des acteurs",
  description: "Associations, paroisses, commerçants, donateurs, prière : chacun son canal, et les contacts utiles.",
  icone: MessagesSquare,
};

const EVENEMENTS: Section = {
  href: "/evenements",
  titre: "Événements",
  long: "Les événements à venir",
  description: "Le Noël des sans-abris et les autres rendez-vous du quartier.",
  icone: CalendarHeart,
  aussi: ["/noel"],
};

/** Le menu principal sur ordinateur, avant « Tout voir ». */
export const MENU_PRINCIPAL: Section[] = [TROUVER, HORAIRES, ECHANGES, EVENEMENTS];

/** Toutes les rubriques, dans le menu « Tout voir » (téléphone et ordinateur). */
export const SECTIONS: Section[] = [
  {
    href: "/carte",
    titre: "Carte",
    long: "La carte et la liste",
    description: "Lieux d’accueil, maraudes, paroisses et commerces solidaires, avec leurs horaires du jour.",
    icone: Map,
  },
  HORAIRES,
  EVENEMENTS,
  ECHANGES,
  {
    href: "/coordination",
    titre: "Coordination",
    long: "Coordination solidaire",
    description: "Les maraudes se coordonnent en direct : zones couvertes ce soir, repas du jour, besoins à suivre.",
    icone: HeartHandshake,
  },
  {
    href: "/signaler",
    titre: "Signaler",
    long: "Signaler un besoin",
    description: "Une personne a besoin d'aide ? Votre structure manque de quelque chose ? Dites-le.",
    icone: Megaphone,
  },
  {
    href: "/paroisses",
    titre: "Paroisses",
    long: "Les paroisses du cœur de Paris",
    description: "Leurs accueils, leurs repas, et un canal de dialogue ouvert à tous.",
    icone: Church,
  },
  {
    href: "/prieres",
    titre: "Prières",
    long: "Déposer une intention",
    description: "Confier une intention de prière, et prier pour celles des autres.",
    icone: Flame,
  },
  {
    href: "/commerces",
    titre: "Commerces",
    long: "Commerces au grand cœur",
    description: "Le carnet d'adresses des commerçants qui donnent et accueillent.",
    icone: Store,
  },
  {
    href: "/contacts",
    titre: "Contacts",
    long: "Organismes à contacter",
    description: "Associations, services et numéros d'urgence, avec leurs coordonnées.",
    icone: BookUser,
  },
];

/** Les deux portes, en tête du menu « Tout voir ». */
export const PORTES = {
  trouver: TROUVER,
  aider: {
    href: "/aider",
    titre: "Je veux aider",
    long: "Je veux aider",
    description: "Maraudes, événements, dons, inscription d’un organisme.",
    icone: HandHeart,
  } satisfies Section,
};

export const ACCUEIL: Section = {
  href: "/",
  titre: "Accueil",
  long: "Accueil",
  description: "",
  icone: House,
};

export function section(href: string): Section {
  return SECTIONS.find((s) => s.href === href) ?? ACCUEIL;
}
