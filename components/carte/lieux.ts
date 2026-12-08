import { CATEGORIES, Categorie, getCategorie, NomIcone } from "@/lib/categories";
import { AIDES, aidesAction } from "@/lib/aides";
import { TYPES_BESOIN } from "@/data/besoins";
import { TYPES_COMMERCE, OFFRES_COMMERCE } from "@/data/commerces";
import type { Paroisse } from "@/data/paroisses";
import { BesoinPublic, Commerce, OffreCommerce, TypeBesoin } from "@/types/communaute";
import { Aide, Maraude } from "@/types/maraude";
import { normaliser } from "@/lib/format";

/**
 * Les grandes familles de la carte. Les lieux d'accueil passent en premier :
 * ce sont eux qui orientent le mieux une personne qui cherche de l'aide.
 */
export type TypeLieu = "accueil" | "repas" | "maraude" | "paroisse" | "commerce" | "besoin";

/** Un point de la carte, quel que soit son type. */
export type Lieu = {
  cle: string;
  titre: string;
  sousTitre: string;
  lat?: number;
  lng?: number;
  couleur: string;
  fond: string;
  icone: NomIcone;
  /** Texte normalisé pour la recherche. */
  recherche: string;
  /** Les besoins auxquels ce lieu répond (pour les filtres). */
  aides: Aide[];
  /** Lieu clé du quartier : en tête de liste et toujours visible sur la carte. */
  cle_quartier?: boolean;
} & (
  | { type: "accueil" | "repas" | "maraude"; categorie: Categorie; action: Maraude; surLaCarte: boolean }
  | { type: "besoin"; besoin: BesoinPublic }
  | { type: "paroisse"; paroisse: Paroisse & { actionsLiees: number[] } }
  | { type: "commerce"; commerce: Commerce }
);

export type LieuAction = Extract<Lieu, { action: Maraude }>;

export function estAction(l: Lieu): l is LieuAction {
  return l.type === "accueil" || l.type === "repas" || l.type === "maraude";
}

/**
 * Les familles de la carte. Les maraudes n'y sont plus (choix de Carlito, 7 décembre 2026) :
 * elles suivent un parcours plutôt qu'un point ; leurs fiches s'ouvrent depuis le Programme.
 * Le 8 décembre 2026, Carlito met de côté les paroisses et les commerces solidaires « pour
 * l'instant » (voir FAMILLES_MASQUEES) et fait apparaître les repas solidaires du jour ;
 * les besoins des structures (dons demandés) sortent aussi de la carte.
 */
export const ORDRE_TYPES: TypeLieu[] = ["accueil", "repas"];

/** Familles gardées dans les données mais pas montrées sur la carte, pour l'instant. */
export const FAMILLES_MASQUEES: TypeLieu[] = ["paroisse", "commerce", "besoin"];

/** Couleurs douces, une par famille, pour s'y retrouver d'un coup d'œil. */
export const TYPES: Record<TypeLieu, { libelle: string; court: string; couleur: string; fond: string; icone: NomIcone }> = {
  accueil: { libelle: "Lieux d’accueil", court: "Lieux d’accueil", couleur: "#4E958A", fond: "#E6F2EF", icone: "door-open" },
  repas: { libelle: "Repas solidaires du jour", court: "Repas du jour", couleur: "#C27C12", fond: "#FDF2DE", icone: "soup" },
  maraude: { libelle: "Maraudes", court: "Maraudes", couleur: "#C77E66", fond: "#F8ECE6", icone: "footprints" },
  paroisse: { libelle: "Paroisses", court: "Paroisses", couleur: "#8079B3", fond: "#EFEDF7", icone: "church" },
  commerce: { libelle: "Commerces solidaires", court: "Commerces", couleur: "#BE9447", fond: "#FBF3E2", icone: "store" },
  besoin: { libelle: "Besoins des structures", court: "Besoins", couleur: "#CF6A64", fond: "#FBECEA", icone: "megaphone" },
};

export { normaliser };

/** Ce qu'offre un commerce, rapporté aux besoins de la carte. */
const AIDES_OFFRE: Record<OffreCommerce, Aide[]> = {
  invendus: ["repas"],
  suspendu: ["repas"],
  eau: ["repas"],
  toilettes: ["douche"],
  recharge: ["numerique"],
  vetements: ["vetements"],
  hygiene: ["douche"],
  collecte: [],
  noel: [],
};

/** Ce que demande un besoin signalé, rapporté aux besoins de la carte. */
const AIDES_BESOIN: Partial<Record<TypeBesoin, Aide>> = {
  repas: "repas",
  "boisson-chaude": "repas",
  vetements: "vetements",
  hygiene: "douche",
  soins: "sante",
  ecoute: "ecoute",
  hebergement: "abri",
  demarches: "social",
};

export function genreAction(a: Maraude): "accueil" | "maraude" {
  return a.genre ?? (getCategorie(a) === "Maraude" ? "maraude" : "accueil");
}

export function lieuAction(a: Maraude, surLaCarte: boolean): Lieu {
  const categorie = getCategorie(a);
  // Les repas solidaires ont leur famille (les lieux clés restent des lieux d'accueil).
  const genre = genreAction(a);
  const type: TypeLieu & ("accueil" | "repas" | "maraude") = genre === "accueil" && categorie === "Repas" && !a.lieu_cle ? "repas" : genre;
  const aides = aidesAction(a);
  // L'icône dit l'aide principale ; la couleur, la famille du lieu.
  const icone = type === "maraude" ? "footprints" : a.lieu_cle ? "door-open" : CATEGORIES[categorie].icone;
  return {
    cle: `action-${a.id}`,
    type,
    categorie,
    aides,
    action: a,
    surLaCarte,
    cle_quartier: a.lieu_cle,
    titre: a.nom,
    sousTitre: a.association,
    lat: a.lat,
    lng: a.lng,
    couleur: TYPES[type].couleur,
    fond: TYPES[type].fond,
    icone,
    recherche: normaliser(
      [
        a.nom,
        a.association,
        a.adresse,
        a.secteur,
        a.description,
        a.public,
        TYPES[type].libelle,
        CATEGORIES[categorie].label,
        a.jours.join(" "),
        a.types_aide?.join(" "),
        aides.map((x) => AIDES[x].libelle).join(" "),
        a.services?.map((s) => `${s.nom} ${s.detail ?? ""}`).join(" "),
      ]
        .filter(Boolean)
        .join(" ")
    ),
  };
}

export function lieuParoisse(p: Paroisse & { actionsLiees: number[] }, aides: Aide[] = []): Lieu {
  return {
    cle: `paroisse-${p.id}`,
    type: "paroisse",
    aides,
    paroisse: p,
    titre: p.nom,
    sousTitre: `Paroisse · ${p.quartier}`,
    lat: p.lat,
    lng: p.lng,
    couleur: TYPES.paroisse.couleur,
    fond: TYPES.paroisse.fond,
    icone: TYPES.paroisse.icone,
    recherche: normaliser(`${p.nom} paroisse eglise ${p.quartier} ${p.adresse} ${p.presentation}`),
  };
}

export function lieuCommerce(c: Commerce): Lieu {
  return {
    cle: `commerce-${c.id}`,
    type: "commerce",
    aides: [...new Set(c.offres.flatMap((o) => AIDES_OFFRE[o]))],
    commerce: c,
    titre: c.nom,
    sousTitre: TYPES_COMMERCE[c.type],
    lat: c.lat,
    lng: c.lng,
    couleur: TYPES.commerce.couleur,
    fond: TYPES.commerce.fond,
    icone: TYPES.commerce.icone,
    recherche: normaliser(
      `${c.nom} commerce ${TYPES_COMMERCE[c.type]} ${c.adresse} ${c.description} ${c.offres.map((o) => OFFRES_COMMERCE[o].libelle).join(" ")}`
    ),
  };
}

export function lieuBesoin(b: BesoinPublic): Lieu {
  const libelles = b.types.map((t) => TYPES_BESOIN[t].libelle);
  return {
    cle: `besoin-${b.id}`,
    type: "besoin",
    aides: [...new Set(b.types.flatMap((t) => AIDES_BESOIN[t] ?? []))],
    besoin: b,
    titre: libelles.join(" · "),
    sousTitre: b.lieu,
    lat: b.lat,
    lng: b.lng,
    couleur: b.statut === "resolu" ? "#5E8C6A" : b.statut === "pris-en-charge" ? "#BE9447" : TYPES.besoin.couleur,
    fond: TYPES.besoin.fond,
    icone: TYPES.besoin.icone,
    recherche: normaliser(`besoin signalement ${libelles.join(" ")} ${b.lieu} ${b.description}`),
  };
}
