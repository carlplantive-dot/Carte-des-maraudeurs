import {
  BookUser,
  CalendarClock,
  Church,
  Flame,
  House,
  Map,
  Megaphone,
  MessagesSquare,
  Star,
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
}

export const SECTIONS: Section[] = [
  {
    href: "/carte",
    titre: "Carte",
    long: "La carte des initiatives",
    description: "Maraudes, repas, vestiaires, accueils, paroisses et commerces solidaires du quartier.",
    icone: Map,
  },
  {
    href: "/horaires",
    titre: "Horaires",
    long: "Horaires des maraudes",
    description: "Qui passe où, et quand : le programme de la semaine, jour par jour.",
    icone: CalendarClock,
  },
  {
    href: "/contacts",
    titre: "Contacts",
    long: "Organismes à contacter",
    description: "Associations, services et numéros d'urgence, avec leurs coordonnées.",
    icone: BookUser,
  },
  {
    href: "/commerces",
    titre: "Commerces",
    long: "Commerces au grand cœur",
    description: "Le carnet d'adresses des commerçants qui donnent et accueillent.",
    icone: Store,
  },
  {
    href: "/signaler",
    titre: "Signaler",
    long: "Signaler un besoin",
    description: "Une personne a besoin d'aide ? Votre structure manque de quelque chose ? Dites-le.",
    icone: Megaphone,
  },
  {
    href: "/echanges",
    titre: "Échanges",
    long: "Le canal des acteurs",
    description: "Associations, maraudeurs, bénévoles et commerçants se parlent et s'organisent.",
    icone: MessagesSquare,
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
    href: "/noel",
    titre: "Noël",
    long: "Le Noël des sans-abris",
    description: "Chaque hiver, un grand rendez-vous fraternel au cœur de Paris.",
    icone: Star,
  },
];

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
