import { CANAUX } from "@/data/canaux";
import { choix, erreur, estAdmin, json, lireCorps, nouvelId, texte, traiter } from "@/lib/api";
import { COLLECTIONS, store } from "@/lib/store";
import { AbonneAlertes, Besoin, CanalId, CommercePropose, Correction, Element, Engagement, InscriptionNoel, Intention, Message } from "@/types/communaute";

export const dynamic = "force-dynamic";

const CANAUX_IDS = Object.keys(CANAUX) as CanalId[];

function nonAutorise() {
  if (!process.env.ADMIN_TOKEN) {
    return erreur("La modération n’est pas activée : définissez la variable d’environnement ADMIN_TOKEN.", 503);
  }
  return erreur("Code d’accès incorrect.", 401);
}

async function avecSignalements<T extends Element>(col: string, items: T[]): Promise<T[]> {
  const n = await store.lireChamps(col, "signalements", items.map((i) => i.id));
  return items.map((i) => ({ ...i, signalements: n[i.id] ?? i.signalements ?? 0 }));
}

/** Tableau de bord de modération : tout, y compris les contenus masqués et privés. */
export async function GET(request: Request) {
  return traiter(async () => {
    if (!estAdmin(request)) return nonAutorise();

    const messages = Object.fromEntries(
      await Promise.all(
        CANAUX_IDS.map(async (c) => {
          const col = COLLECTIONS.messages(c);
          return [c, await avecSignalements(col, await store.lister<Message>(col, 200))] as const;
        })
      )
    );
    const intentions = await store.lister<Intention>(COLLECTIONS.intentions, 1000);
    const prieres = await store.lireChamps(COLLECTIONS.intentions, "prieres", intentions.map((i) => i.id));

    return json({
      stockage: store.infos(),
      messages,
      besoins: await avecSignalements(COLLECTIONS.besoins, await store.lister<Besoin>(COLLECTIONS.besoins, 500)),
      intentions: await avecSignalements(
        COLLECTIONS.intentions,
        intentions.map((i) => ({ ...i, prieres: prieres[i.id] ?? 0 }))
      ),
      commerces: await store.lister<CommercePropose>(COLLECTIONS.commerces, 500),
      noel: await store.lister<InscriptionNoel>(COLLECTIONS.noel, 5000),
      engagements: await store.lister<Engagement>(COLLECTIONS.engagements, 5000),
      corrections: await store.lister<Correction>(COLLECTIONS.corrections, 1000),
      abonnes: await store.lister<AbonneAlertes>(COLLECTIONS.abonnesAlertes, 500),
    });
  });
}

/** Actions de modération. */
export async function POST(request: Request) {
  return traiter(async () => {
    if (!estAdmin(request)) return nonAutorise();
    const corps = await lireCorps(request);
    const action = choix(
      corps.action,
      ["masquer", "afficher", "supprimer", "approuver", "refuser", "publier", "traiter"] as const,
      "une action"
    );

    if (action === "publier") {
      const canal = choix(corps.canal, CANAUX_IDS, "un canal");
      const message: Message = {
        id: nouvelId(),
        creeLe: new Date().toISOString(),
        canal,
        auteur: "Équipe Veille Paris Centre",
        role: "equipe",
        texte: texte(corps.texte, { nom: "le message", requis: true, min: 2, max: 2000, multiligne: true })!,
      };
      await store.ajouter(COLLECTIONS.messages(canal), message, 800);
      return json({ message }, 201);
    }

    const type = choix(corps.type, ["message", "besoin", "intention", "commerce", "noel", "engagement", "correction", "abonne"] as const, "un type de contenu");
    const id = texte(corps.id, { nom: "l’identifiant", requis: true, max: 40 })!;
    const col =
      type === "message"
        ? COLLECTIONS.messages(choix(corps.canal, CANAUX_IDS, "un canal"))
        : COLLECTIONS[
            type === "besoin"
              ? "besoins"
              : type === "intention"
                ? "intentions"
                : type === "commerce"
                  ? "commerces"
                  : type === "engagement"
                    ? "engagements"
                    : type === "correction"
                      ? "corrections"
                      : type === "abonne"
                        ? "abonnesAlertes"
                        : "noel"
          ];

    if (action === "traiter") {
      if (type !== "correction") return erreur("Seules les erreurs signalées se traitent.");
      const maj = await store.modifier<Correction>(col, id, (c) => ({ ...c, traitee: !c.traitee }));
      return maj ? json({ ok: true }) : erreur("Signalement introuvable.", 404);
    }

    if (action === "supprimer") {
      await store.supprimer(col, id);
      return json({ ok: true });
    }

    if (action === "approuver" || action === "refuser") {
      if (type !== "commerce") return erreur("Seules les fiches commerce s’approuvent.");
      const maj = await store.modifier<CommercePropose>(col, id, (c) => ({
        ...c,
        statut: action === "approuver" ? "approuve" : "refuse",
      }));
      return maj ? json({ ok: true }) : erreur("Fiche introuvable.", 404);
    }

    const maj = await store.modifier<Element>(col, id, (e) => ({
      ...e,
      masque: action === "masquer",
      signalements: action === "afficher" ? 0 : e.signalements,
    }));
    if (action === "afficher") {
      const n = (await store.lireChamps(col, "signalements", [id]))[id] ?? 0;
      if (n > 0) await store.incrementerChamp(col, "signalements", id, -n);
    }
    return maj ? json({ ok: true }) : erreur("Contenu introuvable.", 404);
  });
}
