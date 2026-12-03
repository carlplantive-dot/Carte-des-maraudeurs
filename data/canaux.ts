import { CanalId, RoleAuteur } from "@/types/communaute";

export interface Canal {
  id: CanalId;
  nom: string;
  description: string;
  /** Message d'accueil épinglé en tête du canal. */
  accueil: string;
}

const CHARTE =
  "Quelques règles pour que ce lieu reste sûr : on ne publie jamais le nom, la photo ou des informations de santé d’une personne accompagnée ; on reste bienveillant ; on n’y règle pas les urgences — en cas de danger, appelez le 115, le 15 ou le 112.";

export const CANAUX: Record<CanalId, Canal> = {
  acteurs: {
    id: "acteurs",
    nom: "Acteurs du quartier",
    description: "Associations, maraudeurs, bénévoles, commerçants et habitants du cœur de Paris : on se parle, on s’entraide.",
    accueil: `Bienvenue dans le canal des acteurs de la solidarité du cœur de Paris ! Présentez-vous, partagez une initiative, proposez un coup de main ou demandez-en un. ${CHARTE}`,
  },
  coordination: {
    id: "coordination",
    nom: "Coordination des maraudes",
    description: "Qui passe où ce soir ? Partagez vos tournées pour mieux couvrir le quartier et éviter les doublons.",
    accueil: `Ce canal sert à coordonner les maraudes entre Châtelet, les Halles, le Marais et les îles : annoncez votre tournée (jour, heure, secteur), relayez une situation à suivre — sans détail permettant d’identifier la personne. ${CHARTE}`,
  },
  noel: {
    id: "noel",
    nom: "Préparer le Noël",
    description: "L’organisation du Noël des sans-abris : bénévoles, dons, logistique, idées.",
    accueil: `Ici se prépare le Noël des sans-abris : répartition des équipes, collecte des dons, décoration, chorales… Toutes les bonnes idées sont les bienvenues. ${CHARTE}`,
  },
  paroisses: {
    id: "paroisses",
    nom: "Dialogue avec les paroisses",
    description: "Un espace d’échange entre les paroisses du cœur de Paris, les associations et les habitants.",
    accueil: `Ce canal relie les paroisses du cœur de Paris aux associations et aux habitants : annonces d’accueils et de repas, besoins de bénévoles, temps de prière ouverts à tous, questions pratiques. ${CHARTE}`,
  },
};

export const CANAUX_ECHANGES: CanalId[] = ["acteurs", "coordination", "noel"];

export const ROLES: Record<RoleAuteur, { libelle: string; couleur: string }> = {
  association: { libelle: "Association", couleur: "#2F6E9E" },
  benevole: { libelle: "Bénévole", couleur: "#3F7A52" },
  paroisse: { libelle: "Paroisse", couleur: "#4E4592" },
  commercant: { libelle: "Commerçant", couleur: "#94650C" },
  riverain: { libelle: "Habitant", couleur: "#6D5F58" },
  "personne-accompagnee": { libelle: "Personne accompagnée", couleur: "#B5457A" },
  equipe: { libelle: "Équipe Cœur de Paris", couleur: "#C9242C" },
};

export const ROLES_PUBLICS: RoleAuteur[] = [
  "association",
  "benevole",
  "paroisse",
  "commercant",
  "riverain",
  "personne-accompagnee",
];
