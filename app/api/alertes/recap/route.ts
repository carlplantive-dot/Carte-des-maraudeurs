import { erreur, estAdmin, json, memeSecret, traiter } from "@/lib/api";
import { envoyerRecapitulatif } from "@/lib/alertes";

export const dynamic = "force-dynamic";

/**
 * Récapitulatif de fin d'après-midi pour les maraudes du soir.
 * Appelé chaque jour par la tâche planifiée de Vercel (vercel.json, CRON_SECRET),
 * ou à la main depuis l'administration.
 */
export async function GET(request: Request) {
  return traiter(async () => {
    const secret = process.env.CRON_SECRET;
    const fourni = request.headers.get("authorization") ?? "";
    const autorise = (!!secret && memeSecret(fourni, `Bearer ${secret}`)) || estAdmin(request);
    if (!autorise) return erreur("Non autorisé.", 401);
    return json(await envoyerRecapitulatif());
  });
}
