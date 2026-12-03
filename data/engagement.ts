import { DisponibiliteEngagement, EnvieEngagement, RythmeEngagement } from "@/types/communaute";

/** Les questions du petit questionnaire « S’engager ». */
export const ENVIES: Record<EnvieEngagement, string> = {
  rencontre: "Aller à la rencontre (maraude)",
  repas: "Préparer ou servir un repas",
  ecoute: "Accueillir, écouter",
  collecte: "Collecter et trier des dons",
  accompagnement: "Accompagner (démarches, cours…)",
  noel: "Le Noël des sans-abris",
  priere: "Porter dans la prière",
};

export const DISPONIBILITES: Record<DisponibiliteEngagement, string> = {
  "semaine-jour": "En semaine, en journée",
  "semaine-soir": "En semaine, le soir",
  "week-end": "Le week-end",
  ponctuel: "Ponctuellement",
};

export const RYTHMES: Record<RythmeEngagement, string> = {
  essayer: "Une fois, pour essayer",
  mensuel: "Environ une fois par mois",
  hebdomadaire: "Chaque semaine",
};
