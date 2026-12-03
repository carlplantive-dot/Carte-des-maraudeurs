import { Commerce, OffreCommerce, TypeCommerce } from "@/types/communaute";

/**
 * Carnet d'adresses des commerces solidaires.
 *
 * ⚠️ Les fiches ci-dessous sont des EXEMPLES (exemple: true) qui illustrent le
 * carnet : noms inventés, adresses limitées à une rue. Remplacez-les par les
 * commerçants partenaires réels, ou validez ceux qui s'inscrivent via le
 * formulaire (page /admin).
 */
export const commerces: Commerce[] = [
  {
    id: "exemple-pain-partage",
    nom: "Au Pain Partagé",
    type: "boulangerie",
    adresse: "Rue Montorgueil, 75002 Paris",
    lat: 48.865,
    lng: 2.3468,
    offres: ["invendus", "suspendu"],
    description: "Les invendus du jour sont remis chaque soir à une maraude du quartier. Une baguette peut être « suspendue » à la caisse pour qui en a besoin.",
    horaires: "Invendus remis vers 20h",
    exemple: true,
  },
  {
    id: "exemple-comptoir-halles",
    nom: "Le Comptoir des Halles",
    type: "cafe",
    adresse: "Rue Rambuteau, 75001 Paris",
    lat: 48.8628,
    lng: 2.3478,
    offres: ["suspendu", "eau", "recharge", "toilettes"],
    description: "Café et soupe suspendus, un verre d’eau, une prise pour recharger son téléphone et l’accès aux toilettes, sans rien demander.",
    horaires: "Tous les jours, 7h – 22h",
    exemple: true,
  },
  {
    id: "exemple-panier-marais",
    nom: "Le Panier du Marais",
    type: "epicerie",
    adresse: "Rue Vieille-du-Temple, 75004 Paris",
    lat: 48.8582,
    lng: 2.3584,
    offres: ["collecte", "invendus"],
    description: "Point de collecte de denrées non périssables tout l’hiver ; fruits et légumes du jour donnés aux associations du quartier.",
    exemple: true,
  },
  {
    id: "exemple-officine",
    nom: "L’Officine du Quartier",
    type: "pharmacie",
    adresse: "Rue de Rivoli, 75004 Paris",
    lat: 48.8568,
    lng: 2.354,
    offres: ["hygiene"],
    description: "Kits d’hygiène préparés pour les maraudes, petits soins et conseils pour les personnes orientées par une association.",
    exemple: true,
  },
  {
    id: "exemple-vestiaire-beaubourg",
    nom: "La Friperie de Beaubourg",
    type: "vetements",
    adresse: "Rue Quincampoix, 75004 Paris",
    lat: 48.8606,
    lng: 2.3505,
    offres: ["vetements", "collecte"],
    description: "Dès les premiers froids, manteaux, gants et bonnets sont reversés aux vestiaires solidaires. Dépôt de vêtements chauds possible en boutique.",
    exemple: true,
  },
  {
    id: "exemple-chez-lucie",
    nom: "Chez Lucie",
    type: "restaurant",
    adresse: "Rue Saint-Denis, 75001 Paris",
    lat: 48.8612,
    lng: 2.3483,
    offres: ["suspendu", "noel"],
    description: "Repas suspendus toute l’année, et le dessert du Noël des sans-abris offert par la maison.",
    exemple: true,
  },
  {
    id: "exemple-coup-de-coeur",
    nom: "Salon Coup de Cœur",
    type: "hygiene",
    adresse: "Rue du Temple, 75003 Paris",
    lat: 48.863,
    lng: 2.357,
    offres: ["hygiene", "noel"],
    description: "Une coupe offerte le premier lundi du mois aux personnes orientées par une maraude, et un stand coiffure le jour du Noël des sans-abris.",
    exemple: true,
  },
];

export const TYPES_COMMERCE: Record<TypeCommerce, string> = {
  boulangerie: "Boulangerie",
  cafe: "Café",
  restaurant: "Restaurant",
  epicerie: "Épicerie",
  pharmacie: "Pharmacie",
  hygiene: "Soins & beauté",
  vetements: "Vêtements",
  autre: "Autre commerce",
};

export const OFFRES_COMMERCE: Record<OffreCommerce, { libelle: string; detail: string }> = {
  invendus: { libelle: "Invendus", detail: "Dons d’invendus alimentaires" },
  suspendu: { libelle: "Suspendu", detail: "Café, repas ou pain « suspendu »" },
  eau: { libelle: "Eau", detail: "Un verre d’eau, une gourde remplie" },
  toilettes: { libelle: "Toilettes", detail: "Accès aux toilettes" },
  recharge: { libelle: "Recharge", detail: "Recharger son téléphone" },
  vetements: { libelle: "Vêtements", detail: "Dons de vêtements" },
  hygiene: { libelle: "Hygiène", detail: "Produits d’hygiène, soins" },
  collecte: { libelle: "Point de collecte", detail: "Dépôt de dons pour les associations" },
  noel: { libelle: "Noël", detail: "Partenaire du Noël des sans-abris" },
};
