import { BookUser, CalendarDays, HeartHandshake, House, Map, Search, type LucideIcon } from "lucide-react";

export interface Section {
  href: string;
  /** Libellé court (barre du bas, en-tête). */
  titre: string;
  /** Titre long (menu). */
  long: string;
  description: string;
  icone: LucideIcon;
  /** Autres adresses qui relèvent de cette rubrique (pour l'onglet actif). */
  aussi?: string[];
}

/**
 * L'application répond à deux besoins : trouver les aides pour orienter une
 * personne, et coordonner les maraudes du quartier. Quatre rubriques, dans
 * l'ordre où le maraudeur s'en sert.
 */
export const TROUVER: Section = {
  href: "/aide",
  titre: "Trouver",
  long: "Trouver une aide",
  description: "Deux questions simples, puis les lieux et les maraudes qui répondent au besoin.",
  icone: Search,
};

export const CARTE: Section = {
  href: "/carte",
  titre: "Carte",
  long: "La carte et la liste",
  description: "Lieux d’accueil et maraudes du secteur, avec leurs horaires du jour.",
  icone: Map,
};

export const PROGRAMME: Section = {
  href: "/programme",
  titre: "Programme",
  long: "Programme des maraudes",
  description: "Qui part quand, et d’où : les maraudes de la semaine, jour par jour.",
  icone: CalendarDays,
};

export const COORDINATION: Section = {
  href: "/coordination",
  titre: "Coordination",
  long: "Coordination des maraudes",
  description: "Qui passe où ce soir, les zones à couvrir, les besoins à suivre et le fil des équipes.",
  icone: HeartHandshake,
};

/** Le menu de l'en-tête sur ordinateur. */
export const MENU_PRINCIPAL: Section[] = [TROUVER, CARTE, PROGRAMME, COORDINATION];

/** Toutes les rubriques, dans le menu (téléphone et ordinateur). */
export const SECTIONS: Section[] = [
  TROUVER,
  CARTE,
  PROGRAMME,
  COORDINATION,
  {
    href: "/contacts",
    titre: "Contacts",
    long: "Organismes à contacter",
    description: "Associations, services et numéros d’urgence, avec leurs coordonnées.",
    icone: BookUser,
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
