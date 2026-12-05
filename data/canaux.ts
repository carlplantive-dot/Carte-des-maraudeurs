import { CanalId, RoleAuteur } from "@/types/communaute";

export interface Canal {
  id: CanalId;
  nom: string;
  description: string;
  /** Message d'accueil épinglé en tête du canal. */
  accueil: string;
  /** La consigne en une ligne, rappelée au-dessus de la conversation. */
  consigne: { titre: string; texte: string };
}

/** Rappel commun à tous les canaux, sous la consigne. */
export const RAPPEL_CANAL = "Jamais de nom, de photo ni de santé d’une personne accompagnée. En cas de danger : 115, 15 ou 112.";

const CHARTE =
  "Quelques règles pour que ce lieu reste sûr : on ne publie jamais le nom, la photo ou des informations de santé d’une personne accompagnée ; on reste bienveillant ; on n’y règle pas les urgences — en cas de danger, appelez le 115, le 15 ou le 112.";

export const CANAUX: Record<CanalId, Canal> = {
  coordination: {
    id: "coordination",
    nom: "Coordination solidaire",
    description: "Les maraudes du quartier se coordonnent en direct : itinéraires, repas, dons, besoins et urgences.",
    accueil: `Ce canal sert à coordonner les maraudes entre Châtelet, les Halles, le Marais et les îles : annoncez votre tournée (jour, heure, secteur), relayez une situation à suivre — sans détail permettant d’identifier la personne. ${CHARTE}`,
    consigne: { titre: "Annoncez votre tournée", texte: "jour, heure, secteur." },
  },
  associations: {
    id: "associations",
    nom: "Associations",
    description: "Les associations du cœur de Paris se parlent : projets, partenariats, besoins, bonnes pratiques.",
    accueil: `Ce canal relie les associations et structures solidaires du cœur de Paris : présentez vos actions, proposez un partenariat, partagez un besoin ou une bonne pratique. La coordination du soir, elle, se fait dans « Coordination solidaire ». ${CHARTE}`,
    consigne: { titre: "Présentez votre association", texte: "vos actions, vos besoins, vos idées de partenariat." },
  },
  paroisses: {
    id: "paroisses",
    nom: "Paroisses",
    description: "Les paroisses du cœur de Paris, les associations et les habitants : accueils, repas, besoins de bénévoles.",
    accueil: `Ce canal relie les paroisses du cœur de Paris aux associations et aux habitants : annonces d’accueils et de repas, besoins de bénévoles, temps de prière ouverts à tous, questions pratiques. ${CHARTE}`,
    consigne: { titre: "Annoncez un accueil ou un repas", texte: "jour, heure, lieu, bénévoles recherchés." },
  },
  commercants: {
    id: "commercants",
    nom: "Commerçants",
    description: "Les commerçants qui donnent : invendus, cafés suspendus, collectes, et ce dont les maraudes ont besoin.",
    accueil: `Bienvenue aux commerçants du cœur de Paris ! Proposez vos invendus, une collecte ou un coup de main, et dites aux maraudes quand passer. ${CHARTE}`,
    consigne: { titre: "Proposez vos invendus", texte: "ce que vous avez, et jusqu’à quelle heure passer." },
  },
  donateurs: {
    id: "donateurs",
    nom: "Donateurs",
    description: "Ce qui manque, où déposer ses dons, ce qui a été reçu : donateurs et associations se répondent.",
    accueil: `Ici, les associations disent ce qui leur manque (vêtements chauds, hygiène, nourriture…) et les donateurs proposent ce qu’ils peuvent donner. Pas d’argent liquide ni de coordonnées bancaires dans les messages. ${CHARTE}`,
    consigne: { titre: "Dites ce que vous donnez", texte: "ou ce qui manque, et où le déposer." },
  },
  acteurs: {
    id: "acteurs",
    nom: "Tout le quartier",
    description: "Associations, maraudeurs, bénévoles, commerçants et habitants du cœur de Paris : on se parle, on s’entraide.",
    accueil: `Bienvenue dans le canal de tous les acteurs de la solidarité du cœur de Paris ! Présentez-vous, partagez une initiative, proposez un coup de main ou demandez-en un. ${CHARTE}`,
    consigne: { titre: "Présentez-vous", texte: "une initiative, un coup de main proposé ou demandé." },
  },
  noel: {
    id: "noel",
    nom: "Préparer le Noël",
    description: "L’organisation du Noël des sans-abris : bénévoles, dons, logistique, idées.",
    accueil: `Ici se prépare le Noël des sans-abris : répartition des équipes, collecte des dons, décoration, chorales… Toutes les bonnes idées sont les bienvenues. ${CHARTE}`,
    consigne: { titre: "Proposez votre aide", texte: "équipes, dons, logistique, idées." },
  },
};

/** Les canaux d'Échanges, un par famille d'acteurs. */
export const CANAUX_FAMILLES: CanalId[] = ["coordination", "associations", "paroisses", "commercants", "donateurs"];
/** Les canaux ouverts à tous et ceux des événements. */
export const CANAUX_AUSSI: CanalId[] = ["acteurs", "noel"];
export const CANAUX_ECHANGES: CanalId[] = [...CANAUX_FAMILLES, ...CANAUX_AUSSI];

/** Le profil proposé par défaut pour écrire dans chaque canal. */
export const ROLE_PAR_CANAL: Record<CanalId, RoleAuteur> = {
  coordination: "association",
  associations: "association",
  paroisses: "paroisse",
  commercants: "commercant",
  donateurs: "donateur",
  acteurs: "benevole",
  noel: "benevole",
};

/** Les profils de ceux qui écrivent : une teinte lisible et un fond pâle (pastille, avatar). */
export const ROLES: Record<RoleAuteur, { libelle: string; couleur: string; fond: string }> = {
  association: { libelle: "Association", couleur: "#2F6E9E", fond: "#E5EEF6" },
  benevole: { libelle: "Bénévole", couleur: "#2C5A3B", fond: "#E6F2EA" },
  paroisse: { libelle: "Paroisse", couleur: "#4E4592", fond: "#EFEDF7" },
  commercant: { libelle: "Commerçant", couleur: "#94650C", fond: "#FFF6E3" },
  donateur: { libelle: "Donateur", couleur: "#8A5A2B", fond: "#F6ECE1" },
  riverain: { libelle: "Habitant", couleur: "#6D5F58", fond: "#F3EEEA" },
  "personne-accompagnee": { libelle: "Personne accompagnée", couleur: "#8E2F5C", fond: "#F8E8EF" },
  equipe: { libelle: "Équipe Cœur de Paris", couleur: "#C9242C", fond: "#FCEBEA" },
};

export const ROLES_PUBLICS: RoleAuteur[] = [
  "association",
  "benevole",
  "paroisse",
  "commercant",
  "donateur",
  "riverain",
  "personne-accompagnee",
];
