import type { Organisme } from "@/components/contacts/AnnuaireOrganismes";
import { getCategorie } from "@/lib/categories";
import { moyensDeContact } from "@/lib/contact";
import { plageHoraire, resumeJours } from "@/lib/time";
import { Maraude } from "@/types/maraude";

/**
 * Les associations et structures du quartier, regroupées à partir de leurs
 * actions : catégories, coordonnées, sites, lien bénévole et actions.
 * Les plus actives d'abord.
 */
export function organismesDepuisActions(actions: Maraude[]): Organisme[] {
  const parNom = new Map<string, Organisme & { _contacts: Set<string> }>();
  for (const a of actions) {
    const o =
      parNom.get(a.association) ??
      ({ nom: a.association, categories: [], contacts: "", sites: [], actions: [], _contacts: new Set<string>() } as Organisme & {
        _contacts: Set<string>;
      });
    const cat = getCategorie(a);
    if (!o.categories.includes(cat)) o.categories.push(cat);
    for (const m of moyensDeContact(a.contact)) if (m.type !== "texte") o._contacts.add(m.libelle);
    if (a.site_web && !o.sites.includes(a.site_web)) o.sites.push(a.site_web);
    if (a.benevole_url && !o.benevole) o.benevole = a.benevole_url;
    o.actions.push({ id: a.id, nom: a.nom, quand: `${resumeJours(a.jours)} · ${plageHoraire(a)}` });
    parNom.set(a.association, o);
  }
  return [...parNom.values()]
    .map(({ _contacts, ...o }) => ({ ...o, contacts: [..._contacts].slice(0, 4).join(" | ") }))
    .sort((a, b) => b.actions.length - a.actions.length || a.nom.localeCompare(b.nom, "fr"));
}

/** L'adresse de la carte qui montre toutes les actions d'un organisme. */
export function lienCarteOrganisme(nom: string): string {
  return `/carte?q=${encodeURIComponent(nom)}`;
}
