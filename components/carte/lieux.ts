import { COUCHES, CATEGORIES, Categorie, categoriesAction, getCategorie, NomIcone } from "@/lib/categories";
import { TYPES_BESOIN } from "@/data/besoins";
import { TYPES_COMMERCE, OFFRES_COMMERCE } from "@/data/commerces";
import type { Paroisse } from "@/data/paroisses";
import { BesoinPublic, Commerce, OffreCommerce, TypeBesoin } from "@/types/communaute";
import { Maraude } from "@/types/maraude";
import { normaliser } from "@/lib/format";

export type TypeLieu = "action" | "besoin" | "paroisse" | "commerce";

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
  /** Les types d'aide auxquels ce lieu répond (pour les filtres). */
  aides: Categorie[];
} & (
  | { type: "action"; categorie: Categorie; action: Maraude; surLaCarte: boolean }
  | { type: "besoin"; besoin: BesoinPublic }
  | { type: "paroisse"; paroisse: Paroisse & { actionsLiees: number[] } }
  | { type: "commerce"; commerce: Commerce }
);

export const ORDRE_TYPES: TypeLieu[] = ["action", "besoin", "paroisse", "commerce"];

export const LIBELLES_TYPES: Record<TypeLieu, string> = {
  action: "Actions solidaires",
  besoin: "Besoins signalés",
  paroisse: "Paroisses",
  commerce: "Commerces solidaires",
};

export { normaliser };

/** Ce qu'offre un commerce, rapporté aux types d'aide de la carte. */
const AIDES_OFFRE: Record<OffreCommerce, Categorie[]> = {
  invendus: ["Repas"],
  suspendu: ["Repas", "Accueil"],
  eau: ["Accueil"],
  toilettes: ["Vêtements"],
  recharge: ["Accueil"],
  vetements: ["Vêtements"],
  hygiene: ["Vêtements", "Soins"],
  collecte: [],
  noel: [],
};

/** Ce que demande un besoin signalé, rapporté aux types d'aide de la carte. */
const AIDES_BESOIN: Partial<Record<TypeBesoin, Categorie>> = {
  repas: "Repas",
  vetements: "Vêtements",
  hygiene: "Vêtements",
  soins: "Soins",
  ecoute: "Accueil",
  hebergement: "Hébergement",
  demarches: "Accompagnement",
};

export function lieuAction(a: Maraude, surLaCarte: boolean): Lieu {
  const categorie = getCategorie(a);
  const cat = CATEGORIES[categorie];
  return {
    cle: `action-${a.id}`,
    type: "action",
    categorie,
    aides: categoriesAction(a),
    action: a,
    surLaCarte,
    titre: a.nom,
    sousTitre: a.association,
    lat: a.lat,
    lng: a.lng,
    couleur: cat.color,
    fond: cat.bg,
    icone: cat.icone,
    recherche: normaliser(
      [a.nom, a.association, a.adresse, a.secteur, a.description, cat.label, a.jours.join(" "), a.types_aide?.join(" ")]
        .filter(Boolean)
        .join(" ")
    ),
  };
}

export function lieuParoisse(p: Paroisse & { actionsLiees: number[] }, aides: Categorie[] = []): Lieu {
  return {
    cle: `paroisse-${p.id}`,
    type: "paroisse",
    aides,
    paroisse: p,
    titre: p.nom,
    sousTitre: `Paroisse · ${p.quartier}`,
    lat: p.lat,
    lng: p.lng,
    couleur: COUCHES.paroisse.color,
    fond: COUCHES.paroisse.bg,
    icone: COUCHES.paroisse.icone,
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
    couleur: COUCHES.commerce.color,
    fond: COUCHES.commerce.bg,
    icone: COUCHES.commerce.icone,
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
    couleur: b.statut === "resolu" ? "#3F7A52" : b.statut === "pris-en-charge" ? "#94650C" : COUCHES.besoin.color,
    fond: COUCHES.besoin.bg,
    icone: COUCHES.besoin.icone,
    recherche: normaliser(`besoin signalement ${libelles.join(" ")} ${b.lieu} ${b.description}`),
  };
}
