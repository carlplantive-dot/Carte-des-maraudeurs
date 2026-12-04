import { Aide, Maraude, ServiceLieu } from "@/types/maraude";
import { NomIcone } from "@/lib/categories";

/**
 * Les besoins d'une personne, tels qu'on les cherche sur la carte :
 * « je veux parler à quelqu'un », « je veux me doucher »…
 * Couleurs : un fond pâle et une teinte assez sombre pour être lue dessus
 * (identité « Veille de nuit »).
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
  ecoute: { libelle: "Écoute et rencontre", court: "Écoute", icone: "heart-handshake", color: "#8E2F5C", bg: "#F8E8EF" },
  repas: { libelle: "Manger", court: "Manger", icone: "soup", color: "#7A5209", bg: "#FBE9C2" },
  douche: { libelle: "Douche et hygiène", court: "Douche", icone: "shower-head", color: "#2B5F80", bg: "#E6F0F6" },
  vetements: { libelle: "Vêtements et laverie", court: "Vêtements", icone: "shirt", color: "#2F6B42", bg: "#E6F1E9" },
  social: { libelle: "Accompagnement social et démarches", court: "Démarches", icone: "briefcase-business", color: "#24577E", bg: "#E5EEF6" },
  sante: { libelle: "Santé et soins", court: "Santé", icone: "stethoscope", color: "#1F6B5C", bg: "#E3F1EE" },
  addictions: { libelle: "Addictions, alcool, drogues", court: "Addictions", icone: "pill", color: "#5F4683", bg: "#EFE9F6" },
  abri: { libelle: "Dormir à l’abri", court: "Dormir", icone: "bed-double", color: "#6E4A2A", bg: "#F1E7DC" },
  numerique: { libelle: "Téléphone, internet, recharge", court: "Internet", icone: "wifi", color: "#4A4F57", bg: "#ECEDEF" },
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

/** Le besoin auquel répond un service : celui qu'il déclare, sinon deviné d'après son nom. */
export function aideDuService(s: ServiceLieu): Aide | undefined {
  return s.aide ?? TOUTES_AIDES.find((a) => MOTS[a].test(s.nom));
}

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
