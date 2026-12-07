import type { ZoneId } from "@/data/zones";

/**
 * Les lieux clés du secteur : là où beaucoup de personnes vivent ou passent la
 * nuit, et que les maraudes veulent voir couverts chaque soir. Seulement des
 * lieux publics connus, jamais un nombre de personnes ni une description.
 * Positions sur le schéma des zones (viewBox 0 0 360 375), approchées.
 * Liste choisie avec Carlito le 7 décembre 2026 (à compléter avec lui).
 */
export interface LieuCle {
  id: string;
  /** Nom complet. */
  nom: string;
  /** Nom court écrit sur le schéma. */
  court: string;
  zone: ZoneId;
  x: number;
  y: number;
  /** Le nom s'écrit sous la pastille (pour ne pas chevaucher un voisin). */
  dessous?: boolean;
  /** Position réelle (approchée), pour la navigation GPS « Y aller ». */
  lat: number;
  lng: number;
}

export const LIEUX_CLES: LieuCle[] = [
  { id: "louvre", nom: "Louvre · arcades de Rivoli", court: "Louvre", zone: "louvre", x: 36, y: 50, lat: 48.8622, lng: 2.3375 },
  { id: "saint-eustache", nom: "Parvis Saint-Eustache", court: "St-Eustache", zone: "eustache", x: 108, y: 17, lat: 48.8632, lng: 2.3447 },
  { id: "piscine", nom: "Piscine Suzanne-Berlioz", court: "Piscine", zone: "forum", x: 92, y: 50, lat: 48.8622, lng: 2.3453 },
  { id: "forum", nom: "Forum des Halles · Canopée", court: "Forum", zone: "forum", x: 118, y: 72, lat: 48.8619, lng: 2.347 },
  { id: "innocents", nom: "Fontaine des Innocents", court: "Innocents", zone: "forum", x: 156, y: 58, lat: 48.8605, lng: 2.3486 },
  { id: "gare-rer", nom: "Gare RER Châtelet-Les Halles", court: "Gare RER", zone: "forum", x: 142, y: 96, dessous: true, lat: 48.8614, lng: 2.347 },
  { id: "pompidou", nom: "Piazza du Centre Pompidou", court: "Pompidou", zone: "beaubourg", x: 204, y: 58, lat: 48.8606, lng: 2.3513 },
  { id: "pont-neuf", nom: "Pont-Neuf · Samaritaine", court: "Pont-Neuf", zone: "pontneuf", x: 58, y: 104, lat: 48.8585, lng: 2.342 },
  { id: "place-chatelet", nom: "Place du Châtelet", court: "Châtelet", zone: "chatelet", x: 134, y: 136, dessous: true, lat: 48.8576, lng: 2.347 },
  { id: "tour-saint-jacques", nom: "Tour Saint-Jacques", court: "Tour St-Jacques", zone: "chatelet", x: 170, y: 134, lat: 48.858, lng: 2.3489 },
  { id: "hotel-de-ville", nom: "Parvis de l’Hôtel de Ville", court: "Hôtel de Ville", zone: "hdv", x: 214, y: 178, lat: 48.8566, lng: 2.3514 },
  { id: "saint-paul", nom: "Métro Saint-Paul", court: "Saint-Paul", zone: "stpaul", x: 322, y: 196, lat: 48.8551, lng: 2.3608 },
  { id: "notre-dame", nom: "Parvis Notre-Dame", court: "Notre-Dame", zone: "notredame", x: 170, y: 222, lat: 48.8534, lng: 2.3488 },
  { id: "saint-michel", nom: "Fontaine Saint-Michel", court: "St-Michel", zone: "stmichel", x: 84, y: 258, lat: 48.8532, lng: 2.3437 },
];

export const LIEU_IDS = LIEUX_CLES.map((l) => l.id);
export const LIEU = Object.fromEntries(LIEUX_CLES.map((l) => [l.id, l])) as Record<string, LieuCle>;

/** Garde les lieux connus, sans doublon, dans l'ordre. */
export function lieuxConnus(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((id): id is string => typeof id === "string" && id in LIEU))];
}
