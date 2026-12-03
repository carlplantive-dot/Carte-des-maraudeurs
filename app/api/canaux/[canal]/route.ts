import { CANAUX, ROLES_PUBLICS } from "@/data/canaux";
import { choix, erreur, estRobot, json, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { listerMessages } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { CanalId, Message } from "@/types/communaute";

export const dynamic = "force-dynamic";

function canalValide(canal: string): canal is CanalId {
  return Object.hasOwn(CANAUX, canal);
}

/** Messages du canal. `?v=` permet de ne rien renvoyer si rien n'a changé. */
export async function GET(request: Request, { params }: { params: Promise<{ canal: string }> }) {
  return traiter(async () => {
    const { canal } = await params;
    if (!canalValide(canal)) return erreur("Canal inconnu.", 404);
    const connue = new URL(request.url).searchParams.get("v");
    const version = await store.version(COLLECTIONS.messages(canal));
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    return json(await listerMessages(canal));
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ canal: string }> }) {
  return traiter(async () => {
    const { canal } = await params;
    if (!canalValide(canal)) return erreur("Canal inconnu.", 404);
    const corps = await lireCorps(request);
    if (estRobot(corps)) return json({ ok: true });

    if ((await limiteDepassee(request, "message-minute", 6, 60)) || (await limiteDepassee(request, "message-jour", 80, 86_400))) {
      return erreur("Vous avez envoyé beaucoup de messages : merci de patienter un peu.", 429);
    }

    const message: Message = {
      id: nouvelId(),
      creeLe: new Date().toISOString(),
      canal,
      auteur: texte(corps.auteur, { nom: "votre prénom ou pseudo", requis: true, min: 2, max: 40 })!,
      role: choix(corps.role, ROLES_PUBLICS, "votre rôle"),
      organisation: texte(corps.organisation, { nom: "le nom de votre structure", max: 60 }),
      texte: texte(corps.texte, { nom: "votre message", requis: true, min: 2, max: 1200, multiligne: true })!,
    };
    await store.ajouter(COLLECTIONS.messages(canal), message, 800);
    return json({ message }, 201);
  });
}
