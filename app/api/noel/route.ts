import { ROLES_NOEL } from "@/data/noel";
import { erreur, estRobot, json, liste, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { compterInscriptionsNoel } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { InscriptionNoel, RoleNoel } from "@/types/communaute";

export const dynamic = "force-dynamic";

export async function GET() {
  return traiter(async () => json(await compterInscriptionsNoel()));
}

export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if (await limiteDepassee(request, "noel-jour", 5, 86_400)) {
      return erreur("Votre inscription a bien été reçue : merci !", 429);
    }
    const email = texte(corps.email, { nom: "votre e-mail", max: 120 });
    const telephone = texte(corps.telephone, { nom: "votre téléphone", max: 30 });
    if (!email && !telephone) return erreur("Merci d’indiquer un e-mail ou un téléphone pour que l’équipe puisse vous recontacter.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erreur("Cette adresse e-mail semble incorrecte.");

    const inscription: InscriptionNoel = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      prenom: texte(corps.prenom, { nom: "votre prénom", requis: true, min: 2, max: 40 })!,
      nom: texte(corps.nom, { nom: "votre nom", max: 60 }),
      email,
      telephone,
      roles: liste(corps.roles, Object.keys(ROLES_NOEL) as RoleNoel[], "au moins une façon de participer"),
      message: texte(corps.message, { nom: "votre message", max: 600, multiligne: true }),
    };
    await store.ajouter(COLLECTIONS.noel, inscription, 5000);
    return json({ ok: true, ...(await compterInscriptionsNoel()) }, 201);
  });
}
