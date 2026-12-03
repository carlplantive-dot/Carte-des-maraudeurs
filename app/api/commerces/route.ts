import { OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { choix, coordonnee, estRobot, erreur, json, liste, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { listerCommercesApprouves } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { CommercePropose, OffreCommerce, TypeCommerce } from "@/types/communaute";

export const dynamic = "force-dynamic";

export async function GET() {
  return traiter(async () => json({ commerces: await listerCommercesApprouves() }));
}

/** Un commerçant propose sa fiche : elle sera publiée après validation. */
export async function POST(request: Request) {
  return traiter(async () => {
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });
    if (await limiteDepassee(request, "commerce-jour", 4, 86_400)) {
      return erreur("Votre demande a bien été reçue : merci de patienter avant d’en envoyer une autre.", 429);
    }
    const siteWeb = texte(corps.site_web, { nom: "le site web", max: 160 });
    if (siteWeb && !/^https?:\/\/[^\s]+$/i.test(siteWeb)) return erreur("Le site web doit commencer par https://");

    const commerce: CommercePropose = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      statut: "en-attente",
      nom: texte(corps.nom, { nom: "le nom du commerce", requis: true, min: 2, max: 80 })!,
      type: choix(corps.type, Object.keys(TYPES_COMMERCE) as TypeCommerce[], "le type de commerce"),
      adresse: texte(corps.adresse, { nom: "l’adresse", requis: true, min: 5, max: 140 })!,
      lat: coordonnee(corps.lat, 48.8, 48.92),
      lng: coordonnee(corps.lng, 2.22, 2.47),
      offres: liste(corps.offres, Object.keys(OFFRES_COMMERCE) as OffreCommerce[], "au moins une façon d’aider"),
      description: texte(corps.description, { nom: "la description", requis: true, min: 10, max: 400, multiligne: true })!,
      horaires: texte(corps.horaires, { nom: "les horaires", max: 100 }),
      contact: texte(corps.contact, { nom: "le contact public", max: 100 }),
      site_web: siteWeb,
      contactPrive: texte(corps.contactPrive, { nom: "votre e-mail ou téléphone", requis: true, min: 5, max: 120 }),
    };
    await store.ajouter(COLLECTIONS.commerces, commerce, 500);
    return json({ ok: true }, 201);
  });
}
