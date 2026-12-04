import { Aide, Maraude } from "@/types/maraude";
import { NomIcone } from "@/lib/categories";

/**
 * Les besoins d'une personne, tels qu'on les cherche sur la carte :
 * « je veux parler à quelqu'un », « je veux me doucher »…
 */
export interface AideInfo {
  libelle: string;
  /** Formulation courte pour les puces de filtre. */
  court: string;
  icone: NomIcone;
  color: string;
  bg: string;
}

export const AIDES: Record<Aide, AideInfo> = {
  ecoute: { libelle: "Écoute et rencontre", court: "Écoute", icone: "heart-handshake", color: "#A8607F", bg: "#F7ECF1" },
  repas: { libelle: "Manger", court: "Manger", icone: "soup", color: "#B07F35", bg: "#FAF1E1" },
  douche: { libelle: "Douche et hygiène", court: "Douche", icone: "shower-head", color: "#4C86A8", bg: "#E8F1F7" },
  vetements: { libelle: "Vêtements et laverie", court: "Vêtements", icone: "shirt", color: "#5E8C6A", bg: "#EAF3EC" },
  social: { libelle: "Accompagnement social et démarches", court: "Démarches", icone: "briefcase-business", color: "#56759C", bg: "#EAEFF6" },
  sante: { libelle: "Santé et soins", court: "Santé", icone: "stethoscope", color: "#3F8C83", bg: "#E5F2F0" },
  addictions: { libelle: "Addictions, alcool, drogues", court: "Addictions", icone: "pill", color: "#8A6BA8", bg: "#F0EBF6" },
  abri: { libelle: "Dormir à l’abri", court: "Dormir", icone: "bed-double", color: "#8C6A4A", bg: "#F3ECE4" },
  numerique: { libelle: "Téléphone, internet, recharge", court: "Internet", icone: "wifi", color: "#6E7F8C", bg: "#EDF0F2" },
};

export const TOUTES_AIDES = Object.keys(AIDES) as Aide[];

const MOTS: Record<Aide, RegExp> = {
  ecoute: /écoute|ecoute|rencontr|convivial|accueil|café|parler|lien social|visite/i,
  repas: /repas|soupe|déjeuner|dejeuner|dîner|diner|petit[- ]déj|goûter|colis|alimentaire|nourriture|sandwich|épicerie/i,
  douche: /douche|hygiène|hygiene|toilettes|bains/i,
  vetements: /vêtement|vetement|vestiaire|\bhabits\b|laverie|buanderie|lessive|machine à laver/i,
  social: /accompagnement social|démarche|demarche|administratif|domiciliation|juridique|\bdroits?\b|emploi|insertion|assistant social|travailleur social|alphabétisation|cours de français|écrivain public/i,
  sante: /\bsoins?\b|santé|médecin|medecin|médical|medical|infirmi|psycholog|psychiatr|dentiste|pédiatre|sage[- ]femme/i,
  addictions: /addict|alcool|drogue|toxico|réduction des risques|csapa|caarud|seringue/i,
  abri: /héberg|heberg|dormir|mise à l.abri|halte de nuit|accueil de nuit/i,
  numerique: /wifi|internet|ordinateur|numérique|numerique|recharger?\b/i,
};

/** Correspondance avec les anciens « types d'aide » des fiches. */
const DU_TYPE: Record<string, Aide> = {
  Repas: "repas",
  Vêtements: "vetements",
  Écoute: "ecoute",
  Accompagnement: "social",
  Soins: "sante",
  Hébergement: "abri",
};

/** Tous les besoins auxquels répond une action ou un lieu. */
export function aidesAction(m: Maraude): Aide[] {
  const toutes = new Set<Aide>(m.aides ?? []);
  for (const s of m.services ?? []) if (s.aide) toutes.add(s.aide);
  for (const t of m.types_aide ?? []) {
    const a = DU_TYPE[t];
    if (a) toutes.add(a);
  }
  // Les fiches détaillées déclarent leurs services : on ne devine que pour les autres.
  if (!m.services) {
    const texte = `${m.nom} ${m.description ?? ""}`;
    for (const a of TOUTES_AIDES) if (MOTS[a].test(texte)) toutes.add(a);
  }
  return TOUTES_AIDES.filter((a) => toutes.has(a));
}
