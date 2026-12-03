import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookUser, ExternalLink, MapPin, MessageSquareText, Phone } from "lucide-react";
import AnnuaireOrganismes, { Organisme } from "@/components/contacts/AnnuaireOrganismes";
import EnTete from "@/components/ui/EnTete";
import { RESSOURCES, URGENCES } from "@/data/urgences";
import { getCategorie } from "@/lib/categories";
import { moyensDeContact } from "@/lib/contact";
import { getActionsCoeur } from "@/lib/initiatives";
import { plageHoraire, resumeJours } from "@/lib/time";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Organismes à contacter",
  description: "Numéros d’urgence, associations et services du cœur de Paris, avec leurs coordonnées.",
};

export default async function PageContacts() {
  const { actions } = await getActionsCoeur();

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
  const organismes: Organisme[] = [...parNom.values()]
    .map(({ _contacts, ...o }) => ({ ...o, contacts: [..._contacts].slice(0, 4).join(" | ") }))
    .sort((a, b) => b.actions.length - a.actions.length || a.nom.localeCompare(b.nom, "fr"));

  return (
    <>
      <EnTete icone={BookUser} surtitre="Contacts" titre="Les organismes à contacter">
        <p>
          Les numéros d’urgence, puis toutes les associations et structures qui agissent au cœur de Paris, avec leurs
          coordonnées. Pour les paroisses, voyez{" "}
          <Link href="/paroisses" className="font-semibold text-coeur hover:underline">
            leur page dédiée
          </Link>
          .
        </p>
      </EnTete>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6">
        <section aria-labelledby="titre-urgences">
          <h2 id="titre-urgences" className="font-display text-3xl font-semibold">
            Numéros d’urgence et d’écoute
          </h2>
          <p className="mt-2 text-encre-douce">Gratuits, joignables 24h/24, depuis n’importe quel téléphone.</p>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {URGENCES.map((u) => (
              <li key={u.numero}>
                <a
                  href={u.sms ? `sms:${u.numero}` : `tel:${u.numero}`}
                  className={`flex h-full items-start gap-4 rounded-3xl border p-5 transition hover:-translate-y-0.5 ${
                    u.prioritaire ? "border-coeur/30 bg-coeur-pale" : "border-sable bg-papier shadow-douce"
                  }`}
                >
                  <span
                    className={`flex h-14 min-w-14 items-center justify-center rounded-2xl px-2 font-display text-2xl font-bold ${
                      u.prioritaire ? "bg-coeur text-white" : "bg-creme-fonce text-encre"
                    }`}
                  >
                    {u.numero}
                  </span>
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold text-encre">
                      {u.sms ? <MessageSquareText className="h-4 w-4" aria-hidden /> : <Phone className="h-4 w-4" aria-hidden />}
                      {u.titre}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-encre-douce">{u.texte}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titre-organismes">
          <h2 id="titre-organismes" className="font-display text-3xl font-semibold">
            Associations et structures du quartier
          </h2>
          <p className="mb-6 mt-2 max-w-2xl text-encre-douce">
            {organismes.length} organismes portent des maraudes, des repas, des vestiaires ou des accueils entre le
            Châtelet, les Halles, le Marais, le Quartier latin et les îles.
          </p>
          <AnnuaireOrganismes organismes={organismes} />
        </section>

        <section aria-labelledby="titre-ressources">
          <h2 id="titre-ressources" className="font-display text-3xl font-semibold">
            Ressources utiles
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {RESSOURCES.map((r) => (
              <li key={r.nom} className="flex flex-col rounded-3xl border border-sable bg-papier p-5 shadow-douce">
                <h3 className="font-semibold text-encre">{r.nom}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-encre-douce">{r.texte}</p>
                {r.adresse && (
                  <p className="mt-3 flex items-start gap-1.5 text-sm text-encre">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
                    {r.adresse}
                  </p>
                )}
                {r.site_web && (
                  <a
                    href={r.site_web}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-coeur hover:underline"
                  >
                    Ouvrir le site
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
          <Link href="/echanges" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
            Une coordonnée a changé ? Prévenez les acteurs du quartier
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      </div>
    </>
  );
}
