/**
 * Le secteur, découpé en zones nommées pour annoncer un itinéraire et voir
 * ce qui est couvert ce soir. Les limites suivent les vraies rues (Rivoli,
 * Sébastopol, Rambuteau, Saint-Michel…) et les quais, à l'échelle ; le tracé
 * est généré par /home/user/gen/zones.py.
 */
export type ZoneId = "louvre" | "eustache" | "forum" | "beaubourg" | "marais" | "pontneuf" | "chatelet" | "hdv" | "stpaul" | "palais" | "notredame" | "louis" | "stmichel" | "maubert" | "tournelle";

export interface Zone {
  id: ZoneId;
  /** Nom complet, avec un repère connu. */
  nom: string;
  /** Nom court écrit sur le schéma. */
  court: string;
  /** Tracé dans le schéma (viewBox 0 0 360 375). */
  d: string;
  /** Où écrire le nom, et où passe le trait d'un itinéraire. */
  x: number;
  y: number;
}

export const LARGEUR_SCHEMA = 360;
export const HAUTEUR_SCHEMA = 375;

/** La Seine, entre les quais. */
export const SEINE = "M359.4 326.6L310.7 320.5L240.1 303.3L190.8 281.9L141.4 256.2L91.9 234.8L56.6 217.6L0.6 203.5L0.6 105.8L45.0 118.8L98.7 140.2L155.1 161.6L197.4 183.1L239.8 206.6L282.1 236.6L324.4 266.6L359.4 288.9Z";

/** Les grands axes, pour se repérer. */
export const AXES = [
  { nom: "rue de Rivoli", points: "-28.2,38.6 70.6,79.3 127.1,100.7 169.4,113.6 225.9,139.3 282.4,167.1 395.3,207.9" },
  { nom: "bd de Sébastopol", points: "169.4,113.6 172.2,0.0" },
  { nom: "bd Saint-Michel", points: "84.7,240.0 70.6,375.0" },
];

export const ZONES: Zone[] = [
  { id: "louvre", nom: "Louvre · Rivoli", court: "Louvre", d: "M70.7 78.4L0.6 49.5L0.6 1.0L77.0 1.0L77.0 80.7Z", x: 38, y: 36 },
  { id: "eustache", nom: "Saint-Eustache · Montorgueil", court: "Saint-Eustache", d: "M78.3 1.0L168.8 1.0L168.8 31.2L78.3 31.2Z", x: 123, y: 15 },
  { id: "forum", nom: "Forum des Halles · Innocents", court: "Forum des Halles", d: "M78.3 81.2L78.3 33.1L168.8 33.1L168.8 112.4L127.2 99.8Z", x: 123, y: 66 },
  { id: "beaubourg", nom: "Beaubourg · Centre Pompidou", court: "Beaubourg", d: "M226.1 138.4L170.0 112.9L170.0 1.0L232.3 1.0L232.3 141.4Z", x: 200, y: 71 },
  { id: "marais", nom: "Marais · Archives", court: "Marais", d: "M359.4 193.9L282.5 166.2L233.6 142.1L233.6 1.0L359.4 1.0Z", x: 296, y: 96 },
  { id: "pontneuf", nom: "Pont-Neuf · quai de la Mégisserie", court: "Pont-Neuf", d: "M99.0 138.4L45.3 116.9L0.6 103.9L0.6 51.5L70.4 80.2L105.2 93.4L105.2 140.7Z", x: 52, y: 94 },
  { id: "chatelet", nom: "Châtelet · tour Saint-Jacques", court: "Châtelet", d: "M155.5 159.8L106.5 141.2L106.5 93.9L126.9 101.7L169.3 114.5L180.1 119.4L180.1 172.2Z", x: 143, y: 131 },
  { id: "hdv", nom: "Hôtel de Ville", court: "Hôtel de Ville", d: "M240.2 204.8L197.9 181.2L181.3 172.9L181.3 120.0L225.7 140.2L256.3 155.3L256.3 216.2Z", x: 219, y: 163 },
  { id: "stpaul", nom: "Saint-Gervais · Saint-Paul", court: "Saint-Paul", d: "M325.0 264.8L282.6 234.8L257.6 217.1L257.6 155.9L282.2 168.1L359.4 195.9L359.4 286.8Z", x: 308, y: 214 },
  { id: "palais", nom: "Île de la Cité · Palais de justice", court: "Palais", d: "M56.4 146.7L98.7 161.7L137.7 175.2L137.7 242.5L134.3 241.2L92.0 217.7L49.7 189.9L21.7 160.1L17.9 144.6Z", x: 88, y: 186 },
  { id: "notredame", nom: "Notre-Dame · square Jean-XXIII", court: "Notre-Dame", d: "M148.1 178.8L183.2 198.0L208.4 225.6L213.7 245.8L194.7 254.0L162.4 251.9L139.0 243.0L139.0 175.6Z", x: 174, y: 225 },
  { id: "louis", nom: "Île Saint-Louis", court: "St-Louis", d: "M230.6 251.6L256.9 247.4L296.3 264.5L334.9 289.6L327.3 301.1L289.5 294.8L248.7 281.9L226.7 265.3Z", x: 282, y: 274 },
  { id: "stmichel", nom: "Saint-Michel · quai des Grands-Augustins", court: "Saint-Michel", d: "M0.6 374.0L0.6 205.4L56.3 219.5L91.6 236.6L109.5 244.4L109.5 374.0Z", x: 42, y: 289 },
  { id: "maubert", nom: "Saint-Séverin · Maubert", court: "Maubert", d: "M110.8 374.0L110.8 245.0L141.0 258.1L190.4 283.8L232.3 302.0L232.3 374.0Z", x: 169, y: 326 },
  { id: "tournelle", nom: "Quai de la Tournelle", court: "Tournelle", d: "M233.6 374.0L233.6 302.5L239.9 305.2L310.5 322.4L359.4 328.6L359.4 374.0Z", x: 289, y: 349 },
];

export const ZONE_IDS = ZONES.map((z) => z.id);

export const NOM_ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z.nom])) as Record<ZoneId, string>;
export const COURT_ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z.court])) as Record<ZoneId, string>;

/** Les 8 grandes zones d'avant le 6 décembre 2026, pour les itinéraires déjà annoncés. */
const ANCIENNES_ZONES: Record<string, ZoneId[]> = {
  halles: ["eustache", "forum"],
  cite: ["palais", "notredame"],
  latin: ["stmichel", "maubert", "tournelle"],
};

/** Zones d'un itinéraire, en développant les anciennes grandes zones. */
export function zonesConnues(zones: string[] = []): ZoneId[] {
  const ids: ZoneId[] = [];
  for (const z of zones) {
    const nouvelles = (ZONE_IDS as string[]).includes(z) ? [z as ZoneId] : (ANCIENNES_ZONES[z] ?? []);
    for (const n of nouvelles) if (!ids.includes(n)) ids.push(n);
  }
  return ids;
}

/** Les couleurs des équipes sur le schéma, dans l'ordre des annonces. */
export const COULEURS_EQUIPES = ["#2F6E9E", "#C27C12", "#3F7A52", "#8E2F5C", "#4E4592", "#0F766E"];
