import { erreur, espaceMaraudesActive, estMaraude, json, limiteDepassee, traiter } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Les coordonnées de la veille sociale du Samusocial de Paris pour les
 * partenaires (présentation « Soirée Maraudes Jeunes », 21 janvier 2025,
 * p. 32). La diapositive dit « Coordonnées à ne pas diffuser » : elles ne
 * partent que vers un téléphone qui a le code d'équipe des maraudes, et ne
 * figurent jamais dans le code envoyé au navigateur.
 */
const CONTACTS = {
  /** Coordination du 115, pour les partenaires : 24 h/24, 7 j/7. */
  telephone: "01 58 46 20 04",
  /** Coordination des Acteurs de la Veille Sociale (CAVS) : du lundi au vendredi, heures de bureau. */
  email: "coordinationveillesociale@samusocial-75.fr",
};

export async function GET(request: Request) {
  return traiter(async () => {
    if (!espaceMaraudesActive()) {
      return erreur("Le code d’équipe n’est pas encore activé sur cette application.", 503);
    }
    if (await limiteDepassee(request, "samu-social", 12, 600)) {
      return erreur("Trop d’essais. Réessayez dans quelques minutes.", 429);
    }
    if (!estMaraude(request)) return erreur("Code d’équipe incorrect.", 401);
    return json(CONTACTS);
  });
}
