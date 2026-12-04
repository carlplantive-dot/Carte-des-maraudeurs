import { Aide, Maraude } from "@/types/maraude";

export type Categorie =
  | "Maraude"
  | "Repas"
  | "Vêtements"
  | "Accueil"
  | "Accompagnement"
  | "Soins"
  | "Hébergement";

/** Nom des icônes (voir components/Icone.tsx et lib/marqueurs.ts). */
export type NomIcone =
  | "footprints"
  | "soup"
  | "shirt"
  | "heart-handshake"
  | "briefcase-business"
  | "stethoscope"
  | "bed-double"
  | "church"
  | "store"
  | "megaphone"
  | "hand-heart"
  | "shower-head"
  | "pill"
  | "wifi"
  | "door-open";

export interface CategorieInfo {
  icone: NomIcone;
  color: string;
  bg: string;
  label: string;
  /** Formulation pour une personne qui cherche de l'aide. */
  besoin: string;
}

export const CATEGORIES: Record<Categorie, CategorieInfo> = {
  Maraude: { icone: "footprints", color: "#C2412D", bg: "#FBEAE6", label: "Maraudes de rue", besoin: "Qu’on vienne vers moi" },
  Repas: { icone: "soup", color: "#C27C12", bg: "#FDF2DE", label: "Repas & petits-déjeuners", besoin: "Manger" },
  Vêtements: { icone: "shirt", color: "#3F7A52", bg: "#E6F2EA", label: "Vêtements & hygiène", besoin: "M’habiller, me laver" },
  Accueil: { icone: "heart-handshake", color: "#B5457A", bg: "#F9E8F0", label: "Accueil & écoute", besoin: "Parler, être écouté" },
  Accompagnement: { icone: "briefcase-business", color: "#2F6E9E", bg: "#E5F0F8", label: "Accompagnement & emploi", besoin: "Démarches, emploi" },
  Soins: { icone: "stethoscope", color: "#1F8478", bg: "#E2F3F1", label: "Soins", besoin: "Me soigner" },
  Hébergement: { icone: "bed-double", color: "#8A5A2B", bg: "#F4ECE2", label: "Hébergement", besoin: "Dormir à l’abri" },
};

export const ALL_CATEGORIES = Object.keys(CATEGORIES) as Categorie[];

/** Couleurs des autres couches de la carte. */
export const COUCHES = {
  paroisse: { icone: "church" as NomIcone, color: "#4E4592", bg: "#ECEAF7", label: "Paroisses" },
  commerce: { icone: "store" as NomIcone, color: "#94650C", bg: "#FFF6E3", label: "Commerces solidaires" },
  besoin: { icone: "megaphone" as NomIcone, color: "#C9242C", bg: "#FCEBEA", label: "Besoins signalés" },
};

const MARAUDE_KEYWORDS = ["maraude", "tournée", "tournees", "rue", "sans-abri", "sdf"];
const REPAS_KEYWORDS = ["repas", "soupe", "déjeuner", "dîner", "nourriture", "pain", "colis", "café", "petit déjeuner", "petits-déjeuners", "alimentation"];
const VETEMENTS_KEYWORDS = ["vêtement", "habit", "textile", "vestiaire", "bagagerie", "hygiène", "habillement"];
const SOINS_KEYWORDS = ["soin", "médic", "santé", "infirmier", "sanitaire", "paramédic"];
const HEBERGEMENT_KEYWORDS = ["héberg", "logement", "dormir", "refuge", "mise à l'abri"];
const ACCOMPAGNEMENT_KEYWORDS = ["emploi", "insertion", "administratif", "droit", "formation", "visemploi", "orientation", "soutien scolaire", "alphabétisation"];

export function getCategorie(maraude: Maraude): Categorie {
  const types = maraude.types_aide ?? [];
  const nom = maraude.nom.toLowerCase();
  const texte = `${nom} ${maraude.description ?? ""}`.toLowerCase();

  // Le genre déclaré d'une fiche prime sur les mots-clés (un lieu d'accueil peut
  // parler de « la maraude » qui oriente vers lui sans en être une).
  if (maraude.genre === "maraude") return "Maraude";
  const peutEtreMaraude = maraude.genre !== "accueil";
  if (peutEtreMaraude && MARAUDE_KEYWORDS.some((k) => nom.includes(k))) return "Maraude";
  if (REPAS_KEYWORDS.some((k) => nom.includes(k))) return "Repas";
  if (types.includes("Hébergement") && HEBERGEMENT_KEYWORDS.some((k) => texte.includes(k))) return "Hébergement";
  if (types.includes("Soins") && SOINS_KEYWORDS.some((k) => nom.includes(k))) return "Soins";
  if (ACCOMPAGNEMENT_KEYWORDS.some((k) => nom.includes(k))) return "Accompagnement";
  if (peutEtreMaraude && MARAUDE_KEYWORDS.some((k) => texte.includes(k)) && texte.includes("maraude")) return "Maraude";
  if (types.includes("Repas") || REPAS_KEYWORDS.some((k) => texte.includes(k))) return "Repas";
  if (types.includes("Vêtements") || VETEMENTS_KEYWORDS.some((k) => texte.includes(k))) return "Vêtements";
  if (types.includes("Soins") || SOINS_KEYWORDS.some((k) => texte.includes(k))) return "Soins";
  if (ACCOMPAGNEMENT_KEYWORDS.some((k) => texte.includes(k)) || types.includes("Accompagnement")) return "Accompagnement";
  return "Accueil";
}

/** Les services détaillés (fiches Soliguide), rapportés aux catégories. */
const CATEGORIE_DE_L_AIDE: Record<Aide, Categorie> = {
  ecoute: "Accueil",
  repas: "Repas",
  douche: "Vêtements",
  vetements: "Vêtements",
  social: "Accompagnement",
  sante: "Soins",
  addictions: "Soins",
  abri: "Hébergement",
  numerique: "Accueil",
};

const CATEGORIE_DU_TYPE: Record<string, Categorie> = {
  Repas: "Repas",
  Vêtements: "Vêtements",
  Écoute: "Accueil",
  Accompagnement: "Accompagnement",
  Hébergement: "Hébergement",
  Soins: "Soins",
};

/**
 * Toutes les aides proposées par une action : sa catégorie principale, plus
 * celles de ses « types d'aide » (une maraude qui distribue aussi des
 * vêtements apparaît dans les deux filtres).
 */
export function categoriesAction(maraude: Maraude): Categorie[] {
  const toutes = new Set<Categorie>([getCategorie(maraude)]);
  for (const t of maraude.types_aide ?? []) {
    const c = CATEGORIE_DU_TYPE[t];
    if (c) toutes.add(c);
  }
  for (const s of maraude.services ?? []) if (s.aide) toutes.add(CATEGORIE_DE_L_AIDE[s.aide]);
  return [...toutes];
}
