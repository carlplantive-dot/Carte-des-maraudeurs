import { MotifCorrection } from "@/types/communaute";

export const MOTIFS_CORRECTION: Record<MotifCorrection, string> = {
  ferme: "Fermé ou n’existe plus",
  horaires: "Les horaires",
  adresse: "L’adresse ou le lieu",
  contact: "Le téléphone ou l’e-mail",
  autre: "Autre chose",
};

/** Au-delà, une vérification est jugée ancienne et la fiche le dit. */
export const VERIFICATION_ANCIENNE_MOIS = 6;
