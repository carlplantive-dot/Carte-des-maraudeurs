import { Maraude } from "@/types/maraude";

/**
 * Le « cœur de Paris » : Châtelet et ses alentours — Les Halles, le Marais,
 * l'Hôtel de Ville, l'île de la Cité et l'île Saint-Louis, Saint-Germain-l'Auxerrois,
 * et les abords immédiats de la rive gauche (Saint-Séverin, Saint-Germain-des-Prés).
 */
export const CENTRE_COEUR: [number, number] = [48.8590, 2.3470]; // Place du Châtelet
export const RAYON_COEUR_KM = 1.6;

/** Limites de déplacement de la carte (un peu plus larges que la zone). */
export const LIMITES_CARTE: [[number, number], [number, number]] = [
  [48.835, 2.305],
  [48.882, 2.39],
];

/** Codes postaux acceptés : Paris Centre (1er–4e) et les arrondissements limitrophes. */
const CODES_POSTAUX_ZONE = ["75001", "75002", "75003", "75004", "75005", "75006", "75010", "75011"];

export function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function estDansLeCoeur(lat: number, lng: number): boolean {
  return distanceKm(CENTRE_COEUR, [lat, lng]) <= RAYON_COEUR_KM;
}

/** Une action dont le lieu change ou n'est pas indiqué (pas d'épingle sur la carte). */
export function estLieuVariable(m: Maraude): boolean {
  return /lieu variable|contacter pour|voir site pour le lieu|^paris\s*$/i.test(m.adresse);
}

export function actionDansLeCoeur(m: Maraude): boolean {
  if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return false;
  // Les lieux clés, même un peu au-delà (Grands Boulevards), servent au quartier.
  if (m.lieu_cle || m.proche_secteur) return true;
  const cp = m.adresse.match(/\b75\d{3}\b/)?.[0];
  if (cp && !CODES_POSTAUX_ZONE.includes(cp)) return false;
  return estDansLeCoeur(m.lat, m.lng);
}

/** Les quartiers mis en avant dans les textes. */
export const QUARTIERS = ["Châtelet", "Les Halles", "Beaubourg", "Le Marais", "Hôtel de Ville", "Île de la Cité", "Île Saint-Louis"];
