import { genreAction } from "@/components/carte/lieux";
import type { FicheContact } from "@/components/echanges/Contacts";

import { commerces as exemples, OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { NOEL } from "@/data/noel";
import { paroisses } from "@/data/paroisses";
import { CATEGORIES, getCategorie } from "@/lib/categories";
import { listerCommercesApprouves } from "@/lib/communaute";
import { domaine, moyensDeContact } from "@/lib/contact";
import { adresseCourte, initiales, pluriel } from "@/lib/format";
import { getActionsCoeur } from "@/lib/initiatives";
import { lienCarteOrganisme, organismesDepuisActions } from "@/lib/organismes";
import { aLieuLe, compareHoraire, formatHeure as heureLisible, getMomentJournee, instantParis } from "@/lib/time";
import { CanalId, Commerce } from "@/types/communaute";

/**
 * Ce que montrent les Échanges : le dernier message de chaque canal (la liste,
 * façon messagerie) et les contacts de la famille d'acteurs de chaque canal.
 */

/** Comment nommer les contacts de chaque canal (« 14 organismes »). */
export const UNITE_CONTACTS: Partial<Record<CanalId, [string, string]>> = {
  coordination: ["organisme", "organismes"],
  associations: ["organisme", "organismes"],
  paroisses: ["paroisse", "paroisses"],
  commercants: ["commerce", "commerces"],
  donateurs: ["lieu de dépôt", "lieux de dépôt"],
};

/** La couche de la carte qui montre les contacts d'un canal. */
export const CARTE_DU_CANAL: Partial<Record<CanalId, string>> = {
  coordination: "/carte?couche=maraude&vue=carte",
  associations: "/carte?vue=carte",
  paroisses: "/carte?couche=paroisse&vue=carte",
  commercants: "/carte?couche=commerce&vue=carte",
  donateurs: "/carte?couche=commerce&vue=carte",
};

/** Un seul lien par site (plusieurs pages d'un même site → la première). */
function unParDomaine(sites: string[]): string[] {
  const vus = new Set<string>();
  return sites.filter((s) => {
    const d = domaine(s);
    if (vus.has(d)) return false;
    vus.add(d);
    return true;
  });
}

function separer(contact?: string) {
  const moyens = moyensDeContact(contact);
  return {
    telephones: moyens.filter((m) => m.type === "tel").map((m) => m.libelle),
    emails: moyens.filter((m) => m.type === "email").map((m) => m.libelle),
  };
}

function ficheCommerce(c: Commerce): FicheContact {
  return {
    id: c.id,
    nom: c.nom,
    initiales: initiales(c.nom),
    sousTitre: `${TYPES_COMMERCE[c.type]} · ${c.offres.map((o) => OFFRES_COMMERCE[o].libelle).join(", ")}`,
    adresse: c.adresse,
    ...separer(c.contact),
    sites: c.site_web ? [c.site_web] : [],
    lienCarte: c.lat !== undefined ? { href: `/carte?commerce=${c.id}`, libelle: "Sur la carte" } : undefined,
    exemple: c.exemple,
  };
}

export interface ContactsCanal {
  fiches: FicheContact[];
  /** Un mot d'introduction au-dessus de la liste (donateurs). */
  intro?: string;
}

/** Les contacts de la famille d'acteurs d'un canal (coordonnées publiques seulement). */
export async function contactsDuCanal(canal: CanalId): Promise<ContactsCanal | null> {
  if (canal === "coordination" || canal === "associations") {
    const { actions } = await getActionsCoeur();
    // Associations : tous les organismes du secteur ; coordination : ceux qui font des maraudes.
    const maraudes = canal === "coordination" ? actions.filter((a) => genreAction(a) === "maraude") : actions;
    const parId = new Map(maraudes.map((a) => [a.id, a]));
    const instant = instantParis();
    return {
      fiches: organismesDepuisActions(maraudes).map((o) => ({
        id: o.nom,
        nom: o.nom,
        initiales: initiales(o.nom),
        sousTitre: `${pluriel(o.actions.length, "action")} · ${o.categories.map((c) => CATEGORIES[c].label).join(", ")}`,
        actions: o.actions.map((a) => {
          const action = parId.get(a.id);
          return { ...a, aujourdhui: action ? aLieuLe(action, instant.jour, instant.mois) : false };
        }),
        ...separer(o.contacts),
        sites: unParDomaine(o.sites).slice(0, 2),
        lienCarte: { href: lienCarteOrganisme(o.nom), libelle: o.actions.length > 1 ? `Ses ${o.actions.length} actions` : "Sur la carte" },
        benevole: o.benevole,
      })),
    };
  }
  if (canal === "paroisses") {
    return {
      fiches: paroisses.map((p) => ({
        id: p.id,
        nom: p.nom,
        initiales: initiales(p.nom.replace(/^(paroisse|église)\s+/i, "")),
        sousTitre: p.quartier,
        adresse: p.adresse,
        telephones: p.telephone ? [p.telephone] : [],
        emails: p.email ? [p.email] : [],
        sites: p.site_web ? [p.site_web] : [],
        lienCarte: { href: `/carte?paroisse=${p.id}`, libelle: "Sur la carte" },
      })),
    };
  }
  if (canal === "commercants" || canal === "donateurs") {
    const tous = [...(await listerCommercesApprouves()), ...exemples];
    if (canal === "commercants") return { fiches: tous.map(ficheCommerce) };
    return {
      fiches: tous.filter((c) => c.offres.some((o) => o === "collecte" || o === "vetements" || o === "hygiene")).map(ficheCommerce),
      intro: `Ce qui aide le plus en ce moment : ${NOEL.dons.map((d) => d.toLowerCase()).join(", ")}. Les associations du canal Maraudes disent aussi ce qui leur manque, au jour le jour.`,
    };
  }
  return null;
}

/** Une maraude prévue ce soir, pour le bandeau « Ce soir » du canal Maraudes. */
export interface Tournee {
  id: number;
  /** « 20h », « 19h45 » */
  heure: string;
  nom: string;
  association: string;
  /** Le secteur parcouru, sinon le point de départ. */
  lieu: string;
  /** Part à partir de 17 h 30 (ou dans la nuit) : compte pour « Ce soir ». */
  soir: boolean;
}

/** 17 h 30 et après, ou avant 6 h : le soir et la nuit des maraudes. */
export function estDuSoir(hhmm?: string): boolean {
  if (!hhmm) return false;
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + (m || 0);
  return t >= 17 * 60 + 30 || t < 6 * 60;
}

/** Les maraudes du secteur prévues aujourd'hui (horaires connus), de la journée comme du soir. */
export async function tourneesDuJour(): Promise<Tournee[]> {
  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  return actions
    .filter((a) => genreAction(a) === "maraude" && aLieuLe(a, instant.jour, instant.mois) && !!getMomentJournee(a))
    .sort(compareHoraire)
    .map((a) => ({
      id: a.id,
      heure: heureLisible(a.horaire_debut),
      nom: a.nom,
      association: a.association,
      lieu: a.secteur || adresseCourte(a.adresse),
      soir: estDuSoir(a.horaire_debut),
    }));
}

/** Un repas servi aujourd'hui dans le secteur (fiches des lieux et des distributions). */
export interface RepasDuJour {
  id: number;
  nom: string;
  association: string;
  lieu: string;
  /** « 19:30 » */
  debut?: string;
  fin?: string;
}

/** Les repas, petits-déjeuners et soupes d'aujourd'hui, du plus tôt au plus tard. */
export async function repasDuJour(): Promise<RepasDuJour[]> {
  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  return actions
    .filter((a) => getCategorie(a) === "Repas" && aLieuLe(a, instant.jour, instant.mois))
    .sort(compareHoraire)
    .map((a) => ({
      id: a.id,
      nom: a.nom,
      association: a.association,
      lieu: adresseCourte(a.adresse),
      debut: a.horaire_debut,
      fin: a.horaire_fin,
    }));
}
