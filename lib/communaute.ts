import "server-only";
import { COLLECTIONS, store } from "@/lib/store";
import { DUREE_VISIBILITE_BESOIN_JOURS, concernePersonne } from "@/data/besoins";
import {
  Besoin,
  BesoinPublic,
  CanalId,
  Commerce,
  DonneesCoordination,
  CommercePropose,
  InscriptionNoel,
  MaraudeInscrite,
  Intention,
  Message,
  SignalementEquipes,
  SuiviSignalements,
} from "@/types/communaute";
import { aSuivre } from "@/data/coordination";

/** Lectures publiques partagées par les pages (rendu serveur) et les routes d'API. */

export async function listerMessages(canal: CanalId, limite = 150) {
  const col = COLLECTIONS.messages(canal);
  const [messages, version] = await Promise.all([store.lister<Message>(col, limite), store.version(col)]);
  return {
    version,
    // Du plus ancien au plus récent, pour l'affichage façon messagerie.
    messages: messages.filter((m) => !m.masque).reverse(),
  };
}

export function versionPublique(b: Besoin): BesoinPublic {
  const { contactPrive, ...publique } = b;
  void contactPrive;
  return publique;
}

async function besoinsRecents() {
  const [besoins, version] = await Promise.all([
    store.lister<Besoin>(COLLECTIONS.besoins, 300),
    store.version(COLLECTIONS.besoins),
  ]);
  const limite = Date.now() - DUREE_VISIBILITE_BESOIN_JOURS * 86_400_000;
  return { version, besoins: besoins.filter((b) => !b.masque && Date.parse(b.creeLe) >= limite) };
}

/**
 * Ce que tout le monde voit : les besoins des structures, et seulement le
 * nombre des signalements de personnes (jamais leur lieu ni leur position).
 */
export async function listerBesoinsPublics(): Promise<{ version: number; besoins: BesoinPublic[]; suivi: SuiviSignalements }> {
  const { version, besoins } = await besoinsRecents();
  const personnes = besoins.filter(concernePersonne);
  return {
    version,
    besoins: besoins.filter((b) => !concernePersonne(b)).map(versionPublique),
    suivi: {
      nouveaux: personnes.filter((b) => b.statut === "nouveau").length,
      enCours: personnes.filter((b) => b.statut === "pris-en-charge").length,
    },
  };
}

/** Pour l'espace des maraudes : les signalements de personnes, avec le contact de qui a signalé. */
export async function listerBesoinsMaraudes(): Promise<{ version: number; besoins: Besoin[] }> {
  const { version, besoins } = await besoinsRecents();
  return { version, besoins: besoins.filter(concernePersonne) };
}

/**
 * La Coordination solidaire.
 * - « fil » (sans code, le choix actuel) : tout le fil, et seulement le nombre
 *   de signalements de personnes (leur détail reste aux maraudes).
 * - « equipe » (code d'équipe) : tout le fil et le détail des signalements.
 * - « public » (si COORDINATION_RESERVEE) : les itinéraires annoncés et le
 *   nombre de choses à suivre, jamais un lieu précis ni un message.
 */
export async function lireCoordination(acces: "public" | "fil" | "equipe"): Promise<DonneesCoordination> {
  const { version, messages } = await listerMessages("coordination");
  if (acces === "fil") {
    const { version: versionSignalements, besoins } = await besoinsRecents();
    const personnes = besoins.filter(concernePersonne);
    return {
      version,
      versionSignalements,
      messages,
      suiviSignalements: {
        nouveaux: personnes.filter((b) => b.statut === "nouveau").length,
        enCours: personnes.filter((b) => b.statut === "pris-en-charge").length,
      },
    };
  }
  if (acces === "public") {
    const { besoins } = await besoinsRecents();
    const ouverts = besoins.filter((b) => concernePersonne(b) && b.statut !== "resolu").length;
    return {
      version,
      verrouille: true,
      compteASuivre: aSuivre(messages).length + ouverts,
      messages: messages
        .filter((m) => m.type === "trajet" && m.zones?.length)
        .map((m) => ({
          id: m.id,
          creeLe: m.creeLe,
          canal: m.canal,
          auteur: m.auteur,
          role: m.role,
          organisation: m.organisation,
          texte: "",
          type: m.type,
          zones: m.zones,
          lieux: m.lieux,
          depart: m.depart,
        })),
    };
  }
  const { version: versionSignalements, besoins } = await listerBesoinsMaraudes();
  const signalements: SignalementEquipes[] = besoins
    .filter((b) => b.statut !== "resolu")
    .map((b) => ({
      id: b.id,
      creeLe: b.creeLe,
      pourQui: b.pourQui,
      lieu: b.lieu,
      description: b.description,
      types: b.types,
      personnes: b.personnes,
      urgence: b.urgence,
      statut: b.statut,
      priseEnChargePar: b.priseEnChargePar,
    }));
  return { version, versionSignalements, messages, signalements };
}

export async function listerIntentionsPubliques(limite = 120) {
  const [toutes, version] = await Promise.all([
    store.lister<Intention>(COLLECTIONS.intentions, 1000),
    store.version(COLLECTIONS.intentions),
  ]);
  const publiques = toutes.filter((i) => i.visibilite === "publique" && !i.masque).slice(0, limite);
  const prieres = await store.lireChamps(COLLECTIONS.intentions, "prieres", publiques.map((i) => i.id));
  const totalPrieres = Object.values(
    await store.lireChamps(COLLECTIONS.intentions, "prieres", toutes.map((i) => i.id))
  ).reduce((a, b) => a + b, 0);
  return {
    version,
    total: toutes.length,
    totalPrieres,
    intentions: publiques.map((i) => ({ ...i, prieres: prieres[i.id] ?? 0 })),
  };
}

export async function listerCommercesApprouves(): Promise<Commerce[]> {
  const proposes = await store.lister<CommercePropose>(COLLECTIONS.commerces, 300);
  return proposes
    .filter((c) => c.statut === "approuve" && !c.masque)
    .map((c) => ({
      id: c.id,
      nom: c.nom,
      type: c.type,
      adresse: c.adresse,
      lat: c.lat,
      lng: c.lng,
      offres: c.offres,
      description: c.description,
      horaires: c.horaires,
      contact: c.contact,
      site_web: c.site_web,
    }));
}

export async function compterInscriptionsNoel() {
  const inscriptions = await store.lister<InscriptionNoel>(COLLECTIONS.noel, 5000);
  return {
    inscrits: inscriptions.length,
    benevoles: inscriptions.filter((i) => i.roles.includes("benevole")).length,
  };
}

/** Les maraudes inscrites avec leurs groupes (Veille Paris Centre). */
export async function listerMaraudesInscrites(): Promise<{ version: number; maraudes: MaraudeInscrite[] }> {
  const col = COLLECTIONS.maraudesInscrites;
  const [maraudes, version] = await Promise.all([store.lister<MaraudeInscrite>(col, 300), store.version(col)]);
  return { version, maraudes: maraudes.filter((m) => !m.masque) };
}
