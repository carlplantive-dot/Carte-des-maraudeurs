/**
 * Signaler une situation inquiétante au Samu social : la ligne réservée aux
 * maraudes (SIAO) et l'adresse du bilan écrit.
 *
 * Les vraies coordonnées sont confidentielles : en attendant que Carlito les
 * donne, l'application montre des coordonnées PROVISOIRES. Tant qu'elles le
 * sont, on n'appelle pas et l'e-mail s'ouvre sans destinataire : un bilan
 * (qui parle d'une personne, de sa santé) ne doit jamais partir vers une
 * adresse qui pourrait appartenir à quelqu'un d'autre.
 */
export const SIAO = {
  telephone: "01 X X X X",
  email: "xxxxxx@gmail.com",
  /** Vrai tant que les coordonnées ci-dessus sont des exemples. */
  provisoire: true,
};

/** « tel:0158… » seulement pour un vrai numéro. */
export function lienTelephoneSiao(): string | null {
  const chiffres = SIAO.telephone.replace(/[\s.]/g, "");
  return !SIAO.provisoire && /^\+?\d{10,12}$/.test(chiffres) ? `tel:${chiffres}` : null;
}

/** Le destinataire du mailto : vide tant que l'adresse est provisoire. */
export const destinataireBilan = () => (SIAO.provisoire ? "" : SIAO.email);

/** Ce qui fait d'une situation une « situation inquiétante ». */
export const EXEMPLES_INQUIETANTE = [
  "Santé qui se dégrade",
  "Grand isolement",
  "Toujours au même endroit",
  "Hygiène très dégradée",
  "Famille, enfants",
  "Femme seule",
  "Besoin d’accès aux droits",
];
