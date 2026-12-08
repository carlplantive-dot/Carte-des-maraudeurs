import { CANAUX, ROLES_PUBLICS } from "@/data/canaux";
import { COORDINATION_RESERVEE, ORDRE_TYPES, TYPES_MESSAGE } from "@/data/coordination";
import { ZONE_IDS, ZoneId } from "@/data/zones";
import { LIEU, LIEU_IDS, lieuxConnus } from "@/data/lieux";
import { choix, erreur, espaceMaraudesActive, estMaraude, estRobot, json, lireCorps, limiteDepassee, nouvelId, texte, traiter } from "@/lib/api";
import { lireCoordination, listerMessages } from "@/lib/communaute";
import { COLLECTIONS, store } from "@/lib/store";
import { CanalId, EtatSuivi, Message, SorteInfo } from "@/types/communaute";

const SORTES: SorteInfo[] = ["passage", "bilan", "presence", "suivi", "revoir"];

export const dynamic = "force-dynamic";

function canalValide(canal: string): canal is CanalId {
  return Object.hasOwn(CANAUX, canal);
}

/**
 * Coordination : ouverte à tous pour l'instant (COORDINATION_RESERVEE). Le code
 * d'équipe ajoute le détail des signalements de passants. Si le fil est un jour
 * réservé, lire, écrire et « Je m'en occupe » demanderont le code.
 */
function accesCoordination(request: Request): "public" | "fil" | "equipe" {
  if (estMaraude(request)) return "equipe";
  return COORDINATION_RESERVEE && espaceMaraudesActive() ? "public" : "fil";
}

const RESERVE_EQUIPES = "Réservé aux équipes de maraude : entrez le code d’équipe.";

/** Messages du canal. `?v=` permet de ne rien renvoyer si rien n'a changé. */
export async function GET(request: Request, { params }: { params: Promise<{ canal: string }> }) {
  return traiter(async () => {
    const { canal } = await params;
    if (!canalValide(canal)) return erreur("Canal inconnu.", 404);
    const parametres = new URL(request.url).searchParams;
    const connue = parametres.get("v");
    const version = await store.version(COLLECTIONS.messages(canal));
    if (canal === "coordination") {
      const acces = accesCoordination(request);
      // Un code envoyé mais faux (changé, mal tapé) : on le dit, même quand rien
      // n'a changé, et on limite les essais pour qu'il ne se devine pas.
      const codeFaux = acces !== "equipe" && espaceMaraudesActive() && !!request.headers.get("authorization");
      if (codeFaux && (await limiteDepassee(request, "code-equipe", 12, 600))) {
        return erreur("Trop d’essais de code : réessayez dans quelques minutes.", 429);
      }
      const refus = codeFaux ? { codeInvalide: true } : {};
      if (connue !== null && Number(connue) === version) {
        if (acces === "public") return json({ version, inchange: true, verrouille: true, ...refus });
        // Les signalements de passants comptent aussi (leur nombre, ou leur détail pour les équipes).
        const connueS = parametres.get("vs");
        const versionSignalements = await store.version(COLLECTIONS.besoins);
        if (connueS !== null && Number(connueS) === versionSignalements) return json({ version, versionSignalements, inchange: true, ...refus });
      }
      return json({ ...(await lireCoordination(acces)), ...refus });
    }
    if (connue !== null && Number(connue) === version) return json({ version, inchange: true });
    return json(await listerMessages(canal));
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ canal: string }> }) {
  return traiter(async () => {
    const { canal } = await params;
    if (!canalValide(canal)) return erreur("Canal inconnu.", 404);
    if (canal === "coordination" && accesCoordination(request) === "public") return erreur(RESERVE_EQUIPES, 401);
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
    // Canal Maraudes : itinéraire, don, besoin, urgence ou info.
    if (canal === "coordination" && corps.type) {
      message.type = choix(corps.type, ORDRE_TYPES, "le type de message");
      if (TYPES_MESSAGE[message.type].suivi) message.suivi = { etat: "ouvert" };
      if (message.type === "trajet") {
        const zones = Array.isArray(corps.zones) ? corps.zones.filter((z): z is ZoneId => ZONE_IDS.includes(z as ZoneId)) : [];
        // Les lieux clés touchés : leurs zones s'ajoutent au trajet, dans l'ordre.
        const lieux = lieuxConnus(corps.lieux).slice(0, LIEU_IDS.length);
        if (lieux.length) message.lieux = lieux;
        for (const l of lieux) if (!zones.includes(LIEU[l].zone)) zones.push(LIEU[l].zone);
        if (zones.length) message.zones = [...new Set(zones)].slice(0, ZONE_IDS.length);
        if (typeof corps.depart === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(corps.depart)) message.depart = corps.depart;
      }
      if (message.type === "besoin" || message.type === "urgence") {
        message.lieu = texte(corps.lieu, { nom: "le lieu", max: 100 });
        // La zone du schéma, pour retrouver le besoin en touchant la carte.
        const zone = Array.isArray(corps.zones) ? corps.zones.find((z): z is ZoneId => ZONE_IDS.includes(z as ZoneId)) : undefined;
        if (zone) message.zones = [zone];
      }
    }
    if (canal === "coordination" && message.type && message.type !== "trajet") {
      // Veille Paris Centre : passage à un lieu, bilan de fin de maraude (rangés en « info »),
      // le lieu concerné et le groupe de la maraude qui écrit.
      if (message.type === "info" && typeof corps.sorte === "string" && SORTES.includes(corps.sorte as SorteInfo)) message.sorte = corps.sorte as SorteInfo;
      message.lieu ??= texte(corps.lieu, { nom: "le lieu", max: 100 });
      const groupe = Number(corps.groupe);
      if (Number.isInteger(groupe) && groupe >= 1 && groupe <= 5) message.groupe = groupe;
    }
    await store.ajouter(COLLECTIONS.messages(canal), message, 800);
    return json({ message }, 201);
  });
}

const ETATS: EtatSuivi[] = ["ouvert", "pris", "regle"];

/** Canal Maraudes : « J'y vais », « Je m'en occupe » ou « Réglé » sur un don, un besoin, une urgence. */
export async function PATCH(request: Request, { params }: { params: Promise<{ canal: string }> }) {
  return traiter(async () => {
    const { canal } = await params;
    if (canal !== "coordination") return erreur("Canal inconnu.", 404);
    if (accesCoordination(request) === "public") return erreur(RESERVE_EQUIPES, 401);
    const corps = await lireCorps(request);
    if (await limiteDepassee(request, "suivi-minute", 20, 60)) {
      return erreur("Beaucoup de mises à jour d’un coup : merci de patienter un peu.", 429);
    }
    const id = texte(corps.id, { nom: "le message", requis: true, max: 40 })!;
    const etat = choix(corps.etat, ETATS, "l’état");
    const par = texte(corps.par, { nom: "votre prénom", requis: etat !== "ouvert", min: 2, max: 40 });
    const maj = await store.modifier<Message>(COLLECTIONS.messages(canal), id, (m) => {
      if (!m.type || !TYPES_MESSAGE[m.type].suivi) return m;
      return { ...m, suivi: etat === "ouvert" ? { etat } : { etat, par, majLe: new Date().toISOString() } };
    });
    if (!maj || maj.masque) return erreur("Ce message n’existe plus.", 404);
    return json({ message: maj });
  });
}
