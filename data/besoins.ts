import { PourQui, StatutBesoin, TypeBesoin } from "@/types/communaute";

export const TYPES_BESOIN: Record<TypeBesoin, { libelle: string; pourStructure?: boolean }> = {
  repas: { libelle: "Un repas" },
  "boisson-chaude": { libelle: "Une boisson chaude" },
  vetements: { libelle: "Vêtements chauds, couverture" },
  hygiene: { libelle: "Hygiène" },
  soins: { libelle: "Soins (non urgents)" },
  ecoute: { libelle: "Écoute, compagnie" },
  hebergement: { libelle: "Un abri pour la nuit" },
  demarches: { libelle: "Démarches, orientation" },
  dons: { libelle: "Des dons matériels", pourStructure: true },
  benevoles: { libelle: "Des bénévoles", pourStructure: true },
  autre: { libelle: "Autre chose" },
};

export const POUR_QUI: Record<PourQui, { libelle: string; aide: string }> = {
  moi: { libelle: "Pour moi", aide: "Vous êtes vous-même dans le besoin." },
  "personne-rencontree": { libelle: "Pour une personne rencontrée", aide: "Vous signalez le besoin d’une personne croisée dans le quartier." },
  structure: { libelle: "Pour notre structure", aide: "Une association, une paroisse ou une maraude manque de quelque chose." },
};

export const STATUTS_BESOIN: Record<StatutBesoin, { libelle: string; classes: string }> = {
  nouveau: { libelle: "Nouveau", classes: "bg-coeur-pale text-coeur-fonce border-coeur/20" },
  "pris-en-charge": { libelle: "Pris en charge", classes: "bg-or-pale text-or-fonce border-or/40" },
  resolu: { libelle: "Résolu", classes: "bg-sauge-pale text-sauge border-sauge/25" },
};

/** Les besoins restent visibles quelques jours, puis disparaissent du fil public. */
export const DUREE_VISIBILITE_BESOIN_JOURS = 7;
