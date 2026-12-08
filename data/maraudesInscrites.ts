import { LIEU, LIEUX_CLES, lieuxConnus } from "@/data/lieux";
import { minutesParis } from "@/data/coordination";
import type { GroupeMaraude, MaraudeInscrite, Message } from "@/types/communaute";

/**
 * Les maraudes inscrites (Veille Paris Centre) : chaque équipe enregistre une
 * fois ses jours, son heure et les trajets habituels de ses groupes. Les soirs
 * où elle sort, ses trajets s'affichent d'eux-mêmes sur la carte du quartier ;
 * le jour même, on peut changer un trajet ou dire « pas de maraude ce soir ».
 */

export const JOURS_COURTS = ["L", "M", "M", "J", "V", "S", "D"];
export const JOURS_LONGS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

/** Couleurs des maraudes sur la carte : franches, lisibles sur le fond crème, jamais le rouge des urgences. */
export const COULEURS_MARAUDES = ["#D9622B", "#2F6FC0", "#1E8A5A", "#7B4FC4", "#C2336E", "#0E8A8A", "#A87C12", "#56657F"];

export const MAX_GROUPES = 5;
export const MAX_LIEUX_GROUPE = LIEUX_CLES.length;

const formatDate = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ
const formatJour = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Europe/Paris" });
const JOUR_ANGLAIS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * La soirée en cours : aujourd'hui, ou la veille avant 6 h (une maraude
 * partie à 21 h tourne encore à 1 h du matin).
 */
export function soiree(maintenant = Date.now()): { date: string; jour: number } {
  const instant = minutesParis(maintenant) < 6 * 60 ? maintenant - 7 * 3_600_000 : maintenant;
  const d = new Date(instant);
  return { date: formatDate.format(d), jour: JOUR_ANGLAIS.indexOf(formatJour.format(d)) };
}

/** Le début de la soirée en cours (6 h du matin, heure de Paris), en millisecondes. */
export function debutSoiree(maintenant = Date.now()): number {
  const depuis6h = (minutesParis(maintenant) - 6 * 60 + 24 * 60) % (24 * 60);
  return maintenant - depuis6h * 60_000 - 60_000;
}

/** « Chaque mercredi », « Lundi et jeudi », « Tous les soirs », « Ce soir seulement » */
export function libelleJours(m: Pick<MaraudeInscrite, "jours" | "date">): string {
  if (!m.jours.length) return "Une seule soirée";
  if (m.jours.length === 7) return "Tous les soirs";
  const noms = [...m.jours].sort((a, b) => a - b).map((j) => JOURS_LONGS[j]);
  if (noms.length === 1) return `Chaque ${noms[0]}`;
  const liste = `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  return liste.charAt(0).toUpperCase() + liste.slice(1);
}

/** Les groupes gardés : lieux connus, sans doublon, au moins un lieu. */
export function groupesValides(groupes: unknown): GroupeMaraude[] {
  if (!Array.isArray(groupes)) return [];
  return groupes
    .map((g) => ({ lieux: lieuxConnus((g as GroupeMaraude | null)?.lieux).slice(0, MAX_LIEUX_GROUPE) }))
    .filter((g) => g.lieux.length > 0)
    .slice(0, MAX_GROUPES);
}

/** Une maraude telle qu'elle sort ce soir. */
export interface MaraudeDuSoir {
  id: string;
  nom: string;
  couleur: string;
  depart: string;
  fin?: string;
  rendezVous?: string;
  groupes: GroupeMaraude[];
  /** Le trajet de ce soir n'est pas l'habituel. */
  change: boolean;
  /** Inscrite (fiche complète) ou simple itinéraire annoncé dans le fil. */
  source: "inscrite" | "annonce";
  inscrite?: MaraudeInscrite;
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
/** Pour trier les départs : la nuit après le soir. */
const ordreDepart = (hhmm: string) => {
  const t = minutes(hhmm);
  return t < 6 * 60 ? t + 24 * 60 : t;
};

/** Les maraudes qui sortent ce soir : inscrites, et itinéraires annoncés dans le fil par d'autres. */
export function maraudesDuSoir(inscrites: MaraudeInscrite[], messages: Message[], maintenant = Date.now()) {
  const { date, jour } = soiree(maintenant);
  const sorties: MaraudeDuSoir[] = [];
  const annulees: MaraudeInscrite[] = [];
  for (const m of inscrites) {
    if (m.masque) continue;
    const prevue = m.jours.length ? m.jours.includes(jour) : m.date === date;
    if (!prevue) continue;
    const c = m.changements?.[date];
    if (c?.annulee) {
      annulees.push(m);
      continue;
    }
    sorties.push({
      id: m.id,
      nom: m.nom,
      couleur: m.couleur,
      depart: c?.depart ?? m.depart,
      fin: m.fin,
      rendezVous: m.rendezVous,
      groupes: c?.groupes?.length ? c.groupes : m.groupes,
      change: Boolean(c?.groupes?.length || c?.depart),
      source: "inscrite",
      inscrite: m,
    });
  }

  // Les itinéraires annoncés aujourd'hui dans le fil (Cœur de Paris s'en sert encore) :
  // la dernière annonce de chaque équipe qui n'est pas déjà inscrite.
  const dejaLa = new Set(sorties.map((s) => s.nom.toLowerCase()));
  const limite = debutSoiree(maintenant);
  const annonces = new Map<string, MaraudeDuSoir>();
  for (const msg of messages) {
    const lieux = lieuxConnus(msg.lieux);
    if (msg.type !== "trajet" || !lieux.length || msg.masque || Date.parse(msg.creeLe) < limite) continue;
    const nom = msg.organisation || msg.auteur;
    if (dejaLa.has(nom.toLowerCase())) continue;
    // Les messages vont du plus ancien au plus récent : la dernière annonce l'emporte.
    annonces.set(nom.toLowerCase(), {
      id: `annonce-${msg.id}`,
      nom,
      couleur: "",
      depart: msg.depart ?? "",
      groupes: [{ lieux }],
      change: false,
      source: "annonce",
    });
  }
  sorties.push(...annonces.values());
  sorties.sort((a, b) => (a.depart ? ordreDepart(a.depart) : 9999) - (b.depart ? ordreDepart(b.depart) : 9999) || a.nom.localeCompare(b.nom));

  // Couleurs : celle de l'inscription, sinon une couleur libre.
  const prises = new Set(sorties.map((s) => s.couleur).filter(Boolean));
  let i = 0;
  for (const s of sorties) {
    if (s.couleur) continue;
    while (prises.has(COULEURS_MARAUDES[i % COULEURS_MARAUDES.length]) && i < COULEURS_MARAUDES.length) i++;
    s.couleur = COULEURS_MARAUDES[i % COULEURS_MARAUDES.length];
    prises.add(s.couleur);
    i++;
  }

  // Qui passe à chaque lieu clé.
  const passages: Record<string, MaraudeDuSoir[]> = {};
  for (const l of LIEUX_CLES) passages[l.id] = [];
  for (const s of sorties) for (const g of s.groupes) for (const l of g.lieux) if (passages[l] && !passages[l].includes(s)) passages[l].push(s);
  const sansPassage = LIEUX_CLES.filter((l) => passages[l.id].length === 0);
  const plusieurs = LIEUX_CLES.filter((l) => passages[l.id].length > 1);
  return { date, jour, maraudes: sorties, annulees, passages, sansPassage, plusieurs };
}

export type QuartierDuSoir = ReturnType<typeof maraudesDuSoir>;

/** Une couleur libre pour une nouvelle inscription. */
export function couleurLibre(inscrites: MaraudeInscrite[]): string {
  const prises = new Map<string, number>();
  for (const m of inscrites) if (!m.masque) prises.set(m.couleur, (prises.get(m.couleur) ?? 0) + 1);
  return [...COULEURS_MARAUDES].sort((a, b) => (prises.get(a) ?? 0) - (prises.get(b) ?? 0))[0];
}

/** « Saint-Eustache → Piscine → Pont-Neuf » */
export function trajetCourt(g: GroupeMaraude): string {
  return g.lieux.map((l) => LIEU[l]?.court ?? l).join(" → ");
}

export const HEURE_VALIDE = /^([01]\d|2[0-3]):[0-5]\d$/;
