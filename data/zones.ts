/**
 * Le secteur, découpé en zones nommées pour annoncer un itinéraire et voir
 * ce qui est couvert ce soir. Un schéma lisible sur téléphone, pas un plan de
 * rues : chacun parle des mêmes zones.
 */
export type ZoneId = "halles" | "beaubourg" | "marais" | "chatelet" | "hdv" | "cite" | "louis" | "latin";

export interface Zone {
  id: ZoneId;
  nom: string;
  /** Tracé dans le schéma (viewBox 0 0 360 250). */
  d: string;
  /** Où écrire le nom, et où passe le trait d'un itinéraire. */
  x: number;
  y: number;
}

export const ZONES: Zone[] = [
  { id: "halles", nom: "Les Halles", d: "M18 18H128V92H18Z", x: 73, y: 56 },
  { id: "beaubourg", nom: "Beaubourg", d: "M128 18H232V92H128Z", x: 180, y: 56 },
  { id: "marais", nom: "Marais", d: "M232 18H342V92H232Z", x: 287, y: 56 },
  { id: "chatelet", nom: "Châtelet", d: "M18 92H150V128Q90 134 18 130Z", x: 84, y: 113 },
  { id: "hdv", nom: "Hôtel de Ville", d: "M150 92H342V142Q240 136 150 128Z", x: 246, y: 117 },
  { id: "cite", nom: "Île de la Cité", d: "M112 158Q170 138 232 156Q176 180 112 168Z", x: 172, y: 162 },
  { id: "louis", nom: "Île Saint-Louis", d: "M242 167Q284 150 330 167Q286 185 242 176Z", x: 286, y: 170 },
  { id: "latin", nom: "Quartier latin", d: "M18 196Q180 186 342 200V238H18Z", x: 180, y: 220 },
];

export const ZONE_IDS = ZONES.map((z) => z.id);

export const NOM_ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z.nom])) as Record<ZoneId, string>;

/** Les couleurs des équipes sur le schéma, dans l'ordre des annonces. */
export const COULEURS_EQUIPES = ["#2F6E9E", "#C27C12", "#3F7A52", "#8E2F5C", "#4E4592", "#0F766E"];
