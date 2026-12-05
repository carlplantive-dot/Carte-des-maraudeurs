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
    prendre: "Je m’en occupe",
    pris: (p) => `${p} s’en occupe`,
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

/** Au-delà, un signalement non réglé quitte « À suivre » (il reste dans le fil). */
export const DUREE_A_SUIVRE_H = 36;

/** Les dons, besoins et urgences pas encore réglés : urgences d'abord, puis les plus récents. */
export function aSuivre(messages: Message[], maintenant = Date.now()): Message[] {
  const limite = maintenant - DUREE_A_SUIVRE_H * 3_600_000;
  return messages
    .filter((m) => m.type && TYPES_MESSAGE[m.type].suivi && m.suivi && m.suivi.etat !== "regle" && Date.parse(m.creeLe) >= limite)
    .sort((a, b) => Number(b.type === "urgence") - Number(a.type === "urgence") || b.creeLe.localeCompare(a.creeLe));
}
