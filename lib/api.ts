import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { store } from "@/lib/store";

/** Erreur de saisie renvoyée telle quelle à l'utilisateur (HTTP 400). */
export class ErreurSaisie extends Error {}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function erreur(message: string, status = 400) {
  return json({ erreur: message }, status);
}

/** Exécute un gestionnaire et transforme les erreurs en réponses propres. */
export async function traiter(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ErreurSaisie) return erreur(err.message, 400);
    console.error("[api]", err);
    return erreur("Une erreur est survenue. Merci de réessayer dans un instant.", 500);
  }
}

export function nouvelId(): string {
  return `${Date.now().toString(36)}${randomBytes(4).toString("hex")}`;
}

const TAILLE_MAX_CORPS = 16_000;

export async function lireCorps(request: Request): Promise<Record<string, unknown>> {
  const longueur = Number(request.headers.get("content-length") ?? 0);
  if (longueur > TAILLE_MAX_CORPS) throw new ErreurSaisie("Votre message est trop long.");
  const texte = await request.text();
  if (texte.length > TAILLE_MAX_CORPS) throw new ErreurSaisie("Votre message est trop long.");
  try {
    const corps = JSON.parse(texte);
    if (!corps || typeof corps !== "object" || Array.isArray(corps)) throw new Error();
    return corps as Record<string, unknown>;
  } catch {
    throw new ErreurSaisie("Requête invalide.");
  }
}

/**
 * Empreinte de l'adresse IP (jamais stockée en clair), pour limiter les abus.
 */
export function empreinteVisiteur(request: Request): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "inconnu";
  const sel = process.env.ADMIN_TOKEN ?? "coeur-de-paris";
  return createHash("sha256").update(`${sel}:${ip}`).digest("hex").slice(0, 24);
}

/** Renvoie true si la limite est dépassée. */
export async function limiteDepassee(request: Request, action: string, max: number, fenetreSecondes: number) {
  const n = await store.compter(`${action}:${empreinteVisiteur(request)}`, fenetreSecondes);
  return n > max;
}

/** Champ « piège » invisible : rempli seulement par les robots. */
export function estRobot(corps: Record<string, unknown>): boolean {
  return typeof corps.site === "string" && corps.site.trim() !== "";
}

// ── Validation ──────────────────────────────────────────────────────────────

const CARACTERES_CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g;

interface OptionsTexte {
  requis?: boolean;
  min?: number;
  max: number;
  multiligne?: boolean;
  nom: string;
}

export function texte(valeur: unknown, o: OptionsTexte): string | undefined {
  if (valeur === undefined || valeur === null || valeur === "") {
    if (o.requis) throw new ErreurSaisie(`Merci d’indiquer ${o.nom}.`);
    return undefined;
  }
  if (typeof valeur !== "string") throw new ErreurSaisie(`${o.nom} est invalide.`);
  let v = valeur.replace(/\r\n?/g, "\n").replace(CARACTERES_CONTROLE, "");
  v = o.multiligne ? v.replace(/\n{3,}/g, "\n\n") : v.replace(/\s+/g, " ");
  v = v.trim();
  if (!v) {
    if (o.requis) throw new ErreurSaisie(`Merci d’indiquer ${o.nom}.`);
    return undefined;
  }
  if (o.min && v.length < o.min) throw new ErreurSaisie(`${majuscule(o.nom)} est un peu court (${o.min} caractères minimum).`);
  if (v.length > o.max) throw new ErreurSaisie(`${majuscule(o.nom)} est trop long (${o.max} caractères maximum).`);
  if ((v.match(/https?:\/\//gi) ?? []).length > 2) throw new ErreurSaisie("Merci de limiter le nombre de liens.");
  return v;
}

export function choix<T extends string>(valeur: unknown, autorises: readonly T[], nom: string, parDefaut?: T): T {
  if ((valeur === undefined || valeur === null || valeur === "") && parDefaut) return parDefaut;
  if (typeof valeur === "string" && (autorises as readonly string[]).includes(valeur)) return valeur as T;
  throw new ErreurSaisie(`Merci de choisir ${nom}.`);
}

export function liste<T extends string>(valeur: unknown, autorises: readonly T[], nom: string, min = 1): T[] {
  const tableau = Array.isArray(valeur) ? valeur : [];
  const propres = [...new Set(tableau.filter((v): v is T => typeof v === "string" && (autorises as readonly string[]).includes(v)))];
  if (propres.length < min) throw new ErreurSaisie(`Merci de choisir ${nom}.`);
  return propres;
}

export function coordonnee(valeur: unknown, min: number, max: number): number | undefined {
  const n = typeof valeur === "number" ? valeur : typeof valeur === "string" ? Number(valeur) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

function majuscule(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Modération ──────────────────────────────────────────────────────────────

function jetonFourni(request: Request): string {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
}

/** Comparaison à temps constant de deux secrets. */
export function memeSecret(fourni: string, attendu: string): boolean {
  const a = Buffer.from(createHash("sha256").update(fourni).digest("hex"));
  const b = Buffer.from(createHash("sha256").update(attendu).digest("hex"));
  return timingSafeEqual(a, b);
}

/** Vérifie le jeton d'administration (en-tête Authorization: Bearer …). */
export function estAdmin(request: Request): boolean {
  const attendu = process.env.ADMIN_TOKEN;
  return !!attendu && memeSecret(jetonFourni(request), attendu);
}

/**
 * Accès à l'espace des maraudes : le code partagé entre les équipes
 * (CODE_MARAUDES), ou celui de l'administration.
 */
export function estMaraude(request: Request): boolean {
  const code = process.env.CODE_MARAUDES;
  return (!!code && memeSecret(jetonFourni(request), code)) || estAdmin(request);
}

export function espaceMaraudesActive(): boolean {
  return !!(process.env.CODE_MARAUDES || process.env.ADMIN_TOKEN);
}

/** Signature courte d'un identifiant (liens de désabonnement). */
export function signer(valeur: string): string {
  const sel = process.env.CODE_MARAUDES ?? process.env.ADMIN_TOKEN ?? "coeur-de-paris";
  return createHash("sha256").update(`${sel}:${valeur}`).digest("hex").slice(0, 32);
}

/** Au-delà de ce nombre de signalements, un contenu est masqué en attendant la modération. */
export const SEUIL_MASQUAGE = 3;
