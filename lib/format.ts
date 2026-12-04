/** « à l'instant », « il y a 5 min », « il y a 3 h », « hier à 21h », « le 12 déc. » */
export function ilYA(iso: string, maintenant: number = Date.now()): string {
  const date = new Date(iso);
  const secondes = Math.max(0, Math.round((maintenant - date.getTime()) / 1000));
  if (secondes < 45) return "à l’instant";
  const minutes = Math.round(secondes / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.round(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  const jours = Math.round(heures / 24);
  if (jours === 1) return `hier à ${heure(date)}`;
  if (jours < 7) return `il y a ${jours} jours`;
  return `le ${date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" })}`;
}

export function heure(date: Date): string {
  return date
    .toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
    .replace(":", "h");
}

export function dateLongue(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
}

export function pluriel(n: number, singulier: string, plurielForme = `${singulier}s`): string {
  return `${n} ${n > 1 ? plurielForme : singulier}`;
}

/** Initiales pour les avatars des messages. */
export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  const lettres = mots.length > 1 ? mots[0][0] + mots[mots.length - 1][0] : (mots[0] ?? "?").slice(0, 2);
  return lettres.toUpperCase();
}

/** « 12 rue Saint-Denis, 75001 Paris » → « 12 rue Saint-Denis · Paris 1er » */
export function adresseCourte(adresse: string): string {
  const m = adresse.match(/^(.*?)[,\s]*750(\d{2})\s*Paris\s*$/i);
  if (!m) return adresse;
  const arrondissement = Number(m[2]);
  const rue = m[1].trim().replace(/,$/, "");
  const suffixe = arrondissement === 1 ? "1er" : `${arrondissement}e`;
  return rue ? `${rue} · Paris ${suffixe}` : `Paris ${suffixe}`;
}

/** Première lettre en capitale. */
export function capitale(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Minuscules, sans accents : « Café » et « cafe » se trouvent l'un l'autre. */
export function normaliser(t: string): string {
  return t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** « 2026-12-04 » → « 4 décembre 2026 ». */
export function dateDuJour(aaaammjj: string): string {
  const [a, m, j] = aaaammjj.split("-").map(Number);
  if (!a || !m || !j) return aaaammjj;
  return new Date(Date.UTC(a, m - 1, j)).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
