export type Jour =
  | "Lundi"
  | "Mardi"
  | "Mercredi"
  | "Jeudi"
  | "Vendredi"
  | "Samedi"
  | "Dimanche";

export type TypeAide =
  | "Repas"
  | "Vêtements"
  | "Écoute"
  | "Accompagnement"
  | "Soins"
  | "Hébergement";

/** Les besoins auxquels répond un lieu : les filtres de la carte. */
export type Aide =
  | "ecoute"
  | "repas"
  | "douche"
  | "vetements"
  | "social"
  | "sante"
  | "addictions"
  | "abri"
  | "numerique";

/** Un service détaillé d'un lieu d'accueil (fiches Soliguide). */
export interface ServiceLieu {
  nom: string;
  /** Le besoin auquel répond ce service (filtre de la carte). */
  aide?: Aide;
  detail?: string;
  /** Horaires propres au service, en clair. */
  horaires?: string;
  /** « Accès libre », « Sur rendez-vous », « Sur inscription »… */
  modalite?: string;
  /** Service saturé, fermé temporairement… */
  alerte?: string;
}

export interface Periode {
  /** Mois de début (1 = janvier, 12 = décembre) */
  mois_debut: number;
  /** Mois de fin.  Si mois_fin < mois_debut, la période chevauche l'année
   *  (ex. nov.–mars : mois_debut=11, mois_fin=3). */
  mois_fin: number;
}

export interface Maraude {
  id: number;
  nom: string;
  association: string;
  adresse: string;
  lat: number;
  lng: number;
  jours: Jour[];
  horaire: string;
  /** Heure de début au format "HH:MM" (24h) — optionnelle */
  horaire_debut?: string;
  /** Heure de fin au format "HH:MM" (24h) — optionnelle.
   *  Peut être ≤ horaire_debut si la maraude passe minuit (ex. "00:00", "06:00"). */
  horaire_fin?: string;
  /** Si absent → toute l'année. Présent → maraude saisonnière. */
  periode?: Periode;
  contact: string;
  secteur?: string;
  // Champs enrichis
  site_web?: string;
  benevole_url?: string;
  types_aide?: TypeAide[];
  pmr?: boolean;       // Accessible PMR
  langues?: string[];  // Langues parlées
  description?: string;
  /** D'où vient l'information (ex. « Diocèse de Paris », « Soliguide »). */
  source?: string;
  /** La page de la source où l'information a été lue. */
  source_url?: string;
  /** Date de la dernière vérification de la fiche, au format AAAA-MM-JJ. */
  verifie_le?: string;
  /** Jusqu'à quand, ou à quelle date, l'information de la source vaut (« Guide 2025-2026, paru le 24 novembre 2025 »). */
  validite?: string;

  // ── Lieux d'accueil détaillés (fiches Soliguide) ──────────────────────────
  /** Lieu clé du quartier : mis en avant sur la carte et sur le site. */
  lieu_cle?: boolean;
  /** Un peu au-delà du secteur (2 km environ) mais utile au quartier : gardé sur la carte. */
  proche_secteur?: boolean;
  /** Force le type de fiche ; sinon déduit (maraude ou lieu d'accueil). */
  genre?: "maraude" | "accueil";
  /** À qui s'adresse le lieu (« Femmes majeures isolées », « Familles »…). */
  public?: string;
  /** Conditions d'accès (« Accès libre », entrée à utiliser…). */
  acces?: string;
  /** Métro et bus les plus proches. */
  transports?: string;
  /** Horaires d'ouverture par jour, ex. { Lundi: "09:00-12:00, 14:00-17:00" }. */
  plages?: Partial<Record<Jour, string>>;
  /** Les services proposés sur place. */
  services?: ServiceLieu[];
  /** Les besoins auxquels répond le lieu (complète ce qui est déduit du texte). */
  aides?: Aide[];
  /** Information importante à afficher en tête (fermeture temporaire…). */
  alerte?: string;
  /** Fermeture temporaire, dates AAAA-MM-JJ incluses. */
  fermeture?: { du: string; au: string };
}
