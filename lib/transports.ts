/**
 * « Métro Hôtel de Ville (lignes 1 et 11) · bus 67, 69, 70 » → les stations,
 * leurs lignes et les bus, pour afficher les pastilles de ligne sur la fiche.
 * Ce qui ne se lit pas ainsi est gardé tel quel, pour ne rien perdre.
 */

export interface Station {
  nom: string;
  lignes: string[];
}

export interface Transports {
  /** « métro », « RER »… tel qu'écrit dans la fiche. */
  mode?: string;
  stations: Station[];
  /** « 67 », « 29 (arrêt Victoires) »… */
  bus: string[];
  /** Les morceaux qui ne sont ni des stations ni des bus. */
  autres: string[];
}

/** Couleurs des lignes de métro (fond, texte). */
const COULEURS_LIGNES: Record<string, [string, string]> = {
  "1": ["#F2C230", "#39302E"],
  "2": ["#2F5DA8", "#FFFFFF"],
  "3": ["#8D8A2B", "#FFFFFF"],
  "3bis": ["#8CC9E3", "#39302E"],
  "4": ["#B4378F", "#FFFFFF"],
  "5": ["#F59B5A", "#39302E"],
  "6": ["#7EC79D", "#39302E"],
  "7": ["#F2A4BE", "#39302E"],
  "7bis": ["#7EC79D", "#39302E"],
  "8": ["#D8A4D6", "#39302E"],
  "9": ["#C2C53A", "#39302E"],
  "10": ["#D3A53C", "#39302E"],
  "11": ["#8C5E24", "#FFFFFF"],
  "12": ["#2E7D5B", "#FFFFFF"],
  "13": ["#8CC9E3", "#39302E"],
  "14": ["#6A3D9A", "#FFFFFF"],
};

export function couleursLigne(ligne: string): [string, string] {
  return COULEURS_LIGNES[ligne] ?? ["#F0E3CF", "#39302E"];
}

function lignes(texte: string): string[] {
  return texte
    .replace(/^lignes?\s+/i, "")
    .split(/\s*(?:,|\bet\b)\s*/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export function lireTransports(texte?: string): Transports | null {
  if (!texte) return null;
  const resultat: Transports = { stations: [], bus: [], autres: [] };
  for (const morceau of texte.split(/\s+·\s+/)) {
    const bus = morceau.match(/^bus\s+(.+)$/i);
    if (bus) {
      resultat.bus.push(...bus[1].split(/,\s*/).map((b) => b.trim()).filter(Boolean));
      continue;
    }
    const metro = morceau.match(/^(métro|metro|rer)\s+(.+)$/i);
    if (metro && resultat.stations.length === 0) {
      resultat.mode = metro[1].toLowerCase() === "rer" ? "RER" : "métro";
      // « Louvre-Rivoli (ligne 1), Pont Neuf (ligne 7) » ou « Bonne Nouvelle, Grands Boulevards (lignes 8 et 9) »
      const stations = [...metro[2].matchAll(/([^,(]+?)\s*(?:\(([^)]*)\))?\s*(?:,|$)/g)]
        .map(([, nom, l]) => ({ nom: nom.trim(), lignes: l ? lignes(l) : [] }))
        .filter((s) => s.nom);
      if (stations.length) {
        resultat.stations = stations;
        continue;
      }
    }
    resultat.autres.push(morceau);
  }
  return resultat;
}
