import type { ZoneId } from "@/data/zones";

/**
 * Types des contenus déposés par la communauté (messages, besoins,
 * intentions de prière, commerces proposés, inscriptions au Noël).
 */

/** Champs communs à tout contenu stocké. */
export interface Element {
  id: string;
  /** Horodatage ISO de création. */
  creeLe: string;
  /** Masqué par la modération (ou automatiquement après plusieurs signalements). */
  masque?: boolean;
  /** Nombre de signalements d'abus reçus. */
  signalements?: number;
}

// ── Canaux de discussion ────────────────────────────────────────────────────

export type CanalId = "acteurs" | "coordination" | "associations" | "paroisses" | "commercants" | "donateurs" | "noel";

export type RoleAuteur =
  | "association"
  | "benevole"
  | "paroisse"
  | "commercant"
  | "donateur"
  | "riverain"
  | "personne-accompagnee"
  | "equipe";

/** Canal Maraudes : la nature d'un message de coordination. */
export type TypeMessage = "trajet" | "distribuer" | "besoin" | "urgence" | "info";

/** Où en est un don, un besoin ou une urgence signalé dans le canal Maraudes. */
export type EtatSuivi = "ouvert" | "pris" | "regle";

export interface SuiviMessage {
  etat: EtatSuivi;
  /** Prénom de celui qui s'en occupe, ou qui l'a réglé. */
  par?: string;
  majLe?: string;
}

export interface Message extends Element {
  canal: CanalId;
  auteur: string;
  role: RoleAuteur;
  organisation?: string;
  texte: string;
  /** Canal Maraudes seulement. */
  type?: TypeMessage;
  /** Dons, besoins et urgences : restent « à suivre » jusqu'à « Réglé ». */
  suivi?: SuiviMessage;
  /** Itinéraire : les zones traversées, dans l'ordre. */
  zones?: ZoneId[];
  /** Itinéraire : les lieux clés où l'équipe passe, dans l'ordre (data/lieux.ts). */
  lieux?: string[];
  /** Itinéraire : l'heure de départ, « 20:30 ». */
  depart?: string;
  /** Besoin, urgence : où. */
  lieu?: string;
  /**
   * Veille Paris Centre : précise un message « info » (passage à un lieu,
   * bilan de fin de maraude). Rangé en « info » pour que Cœur de Paris, qui
   * lit le même fil, l'affiche sans le connaître.
   */
  sorte?: SorteInfo;
  /** Veille Paris Centre : le groupe de la maraude qui écrit (1, 2…). */
  groupe?: number;
}

/** Veille Paris Centre : les familles de phrases du Fil rangées en « info » (Cœur de Paris les affiche comme des infos). */
export type SorteInfo = "passage" | "bilan" | "presence" | "suivi" | "revoir";

// ── Maraudes inscrites (Veille Paris Centre) ────────────────────────────────

/** Ce qui change pour une soirée précise (AAAA-MM-JJ). */
export interface ChangementSoir {
  /** « Pas de maraude ce soir ». */
  annulee?: boolean;
  /** Les lieux clés couverts ce soir, s'ils changent. */
  lieux?: string[];
  depart?: string;
  par?: string;
  majLe?: string;
}

/**
 * Une maraude inscrite par son équipe, avec les lieux clés qu'elle couvre
 * d'habitude (tous groupes confondus, sans trajet) : elle s'affiche d'elle-même
 * sur la carte les soirs où elle sort.
 */
export interface MaraudeInscrite extends Element {
  nom: string;
  couleur: string;
  /** Jours de sortie, 0 = lundi … 6 = dimanche. Vide : une seule soirée (`date`). */
  jours: number[];
  /** Une seule soirée (AAAA-MM-JJ), quand `jours` est vide. */
  date?: string;
  depart: string;
  fin?: string;
  rendezVous?: string;
  /** Les lieux clés couverts (data/lieux.ts). */
  lieux: string[];
  par: string;
  majLe?: string;
  changements?: Record<string, ChangementSoir>;
}

/**
 * Coordination : un signalement de passant (une personne croisée qui a besoin
 * d'aide), montré aux seules équipes, sans le contact de qui l'a signalé.
 */
export interface SignalementEquipes {
  id: string;
  creeLe: string;
  /** « moi » : la personne demande elle-même ; sinon un passant l'a croisée. */
  pourQui: PourQui;
  lieu: string;
  description: string;
  types: TypeBesoin[];
  personnes?: number;
  urgence: "aujourdhui" | "cette-semaine";
  statut: StatutBesoin;
  priseEnChargePar?: string;
}

/** Ce que renvoie la Coordination : tout pour les équipes, l'essentiel public sinon. */
export interface DonneesCoordination {
  version: number;
  /** Version des signalements de passants (équipes seulement). */
  versionSignalements?: number;
  messages: Message[];
  /** Vrai quand il faut le code d'équipe pour lire le fil et écrire. */
  verrouille?: boolean;
  /** Public : combien de choses sont à suivre, sans leur détail. */
  compteASuivre?: number;
  signalements?: SignalementEquipes[];
  /** Sans le code : combien de signalements de personnes attendent ou sont suivis (détail réservé aux maraudes). */
  suiviSignalements?: SuiviSignalements;
  /** Le code envoyé n'est pas (ou plus) le bon : le téléphone l'oublie. */
  codeInvalide?: boolean;
}

// ── Signalements de besoin ─────────────────────────────────────────────────

export type TypeBesoin =
  | "repas"
  | "boisson-chaude"
  | "vetements"
  | "hygiene"
  | "soins"
  | "ecoute"
  | "hebergement"
  | "demarches"
  | "dons"
  | "benevoles"
  | "autre";

export type PourQui = "moi" | "personne-rencontree" | "structure";

export type StatutBesoin = "nouveau" | "pris-en-charge" | "resolu";

export interface Besoin extends Element {
  types: TypeBesoin[];
  pourQui: PourQui;
  /** Repère lisible : « devant l'église Saint-Eustache, côté rue Rambuteau ». */
  lieu: string;
  /** Position approximative (arrondie) — jamais la position exacte d'une personne. */
  lat?: number;
  lng?: number;
  description: string;
  personnes?: number;
  urgence: "aujourdhui" | "cette-semaine";
  statut: StatutBesoin;
  priseEnChargePar?: string;
  majLe?: string;
  /** Coordonnées de la personne qui signale — jamais publiées. */
  contactPrive?: string;
}

/** Version publique d'un besoin (sans le contact privé). */
export type BesoinPublic = Omit<Besoin, "contactPrive">;

/** Ce que le public voit des signalements de personnes : seulement leur nombre. */
export interface SuiviSignalements {
  nouveaux: number;
  enCours: number;
}

/** Une maraude inscrite pour recevoir les signalements par e-mail. */
export interface AbonneAlertes extends Element {
  /** Nom de la maraude ou de l'équipe. */
  nom: string;
  email: string;
  /** Les jours où l'équipe sort : elle reçoit les signalements ces jours-là. */
  jours: string[];
}

// ── Erreurs signalées sur une fiche ────────────────────────────────────────

export type MotifCorrection = "ferme" | "horaires" | "adresse" | "contact" | "autre";

export interface Correction extends Element {
  actionId: number;
  /** Nom de la fiche au moment du signalement. */
  fiche: string;
  motif: MotifCorrection;
  /** Ce qui est juste, d'après la personne. */
  message?: string;
  /** Pour la recontacter — jamais publié. */
  contactPrive?: string;
  traitee?: boolean;
}

// ── Intentions de prière ───────────────────────────────────────────────────

export type VisibiliteIntention = "publique" | "confidentielle";

export interface Intention extends Element {
  texte: string;
  prenom?: string;
  visibilite: VisibiliteIntention;
  /** Nombre de personnes qui ont prié pour cette intention. */
  prieres: number;
}

// ── Commerces solidaires ───────────────────────────────────────────────────

export type TypeCommerce =
  | "boulangerie"
  | "cafe"
  | "restaurant"
  | "epicerie"
  | "pharmacie"
  | "hygiene"
  | "vetements"
  | "autre";

export type OffreCommerce =
  | "invendus"
  | "suspendu"
  | "eau"
  | "toilettes"
  | "recharge"
  | "vetements"
  | "hygiene"
  | "collecte"
  | "noel";

export interface Commerce {
  id: string;
  nom: string;
  type: TypeCommerce;
  adresse: string;
  lat?: number;
  lng?: number;
  offres: OffreCommerce[];
  /** Ce que propose le commerce, en une ou deux phrases. */
  description: string;
  horaires?: string;
  contact?: string;
  site_web?: string;
  /** Fiche d'illustration, à remplacer par les vrais partenaires. */
  exemple?: boolean;
}

export type StatutCommerce = "en-attente" | "approuve" | "refuse";

export interface CommercePropose extends Element, Omit<Commerce, "id" | "exemple"> {
  statut: StatutCommerce;
  /** Personne à contacter pour valider la fiche — jamais publiée. */
  contactPrive?: string;
}

// ── Noël des sans-abris ────────────────────────────────────────────────────

export type RoleNoel = "benevole" | "don" | "commercant" | "paroisse" | "chorale";

export interface InscriptionNoel extends Element {
  prenom: string;
  nom?: string;
  email?: string;
  telephone?: string;
  roles: RoleNoel[];
  message?: string;
}

// ── Engagement bénévole (questionnaire « S'engager ») ─────────────────────

export type EnvieEngagement = "rencontre" | "repas" | "ecoute" | "collecte" | "accompagnement" | "noel" | "priere";
export type DisponibiliteEngagement = "semaine-jour" | "semaine-soir" | "week-end" | "ponctuel";
export type RythmeEngagement = "essayer" | "mensuel" | "hebdomadaire";

export interface Engagement extends Element {
  prenom: string;
  email?: string;
  telephone?: string;
  envies: EnvieEngagement[];
  disponibilites: DisponibiliteEngagement[];
  rythme: RythmeEngagement;
  dejaBenevole: boolean;
  message?: string;
  /** L'action depuis laquelle la personne a cliqué sur « S'engager », s'il y en a une. */
  actionId?: number;
  actionNom?: string;
  association?: string;
}
