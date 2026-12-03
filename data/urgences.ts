export interface NumeroUtile {
  numero: string;
  titre: string;
  texte: string;
  prioritaire?: boolean;
  sms?: boolean;
}

export const URGENCES: NumeroUtile[] = [
  { numero: "115", titre: "Samu social", texte: "Mise à l’abri, personne à la rue en difficulté. Gratuit, 24h/24.", prioritaire: true },
  { numero: "15", titre: "SAMU", texte: "Urgence médicale, malaise, personne inconsciente.", prioritaire: true },
  { numero: "112", titre: "Numéro d’urgence européen", texte: "Depuis n’importe quel téléphone, même sans crédit.", prioritaire: true },
  { numero: "17", titre: "Police secours", texte: "Agression, danger immédiat." },
  { numero: "18", titre: "Pompiers", texte: "Incendie, accident, personne en détresse." },
  { numero: "114", titre: "Urgences par SMS", texte: "Pour les personnes sourdes, malentendantes ou qui ne peuvent pas parler.", sms: true },
  { numero: "3919", titre: "Violences femmes info", texte: "Écoute anonyme et gratuite, 24h/24." },
  { numero: "119", titre: "Enfance en danger", texte: "Gratuit, 24h/24, appel invisible sur les factures." },
  { numero: "3114", titre: "Prévention du suicide", texte: "Écoute par des professionnels, gratuit, 24h/24." },
];

export interface Ressource {
  nom: string;
  texte: string;
  adresse?: string;
  site_web?: string;
}

export const RESSOURCES: Ressource[] = [
  {
    nom: "Soliguide",
    texte: "Le guide de la solidarité : où manger, se laver, se soigner, se faire domicilier… partout en France.",
    site_web: "https://soliguide.fr",
  },
  {
    nom: "Mairie de Paris Centre",
    texte: "Services sociaux de proximité, domiciliation, aides de la Ville pour les 1er, 2e, 3e et 4e arrondissements.",
    adresse: "2 rue Eugène Spuller, 75003 Paris",
  },
  {
    nom: "Diocèse de Paris — solidarité",
    texte: "Les maraudes et actions solidaires des paroisses parisiennes.",
    site_web: "https://dioceseparis.fr/-maraudes-5828-.html",
  },
];
