import Link from "next/link";
import { ChevronDown, Globe, Mail, Map as IconeCarte, MapPin, Phone } from "lucide-react";
import { domaine } from "@/lib/contact";

export interface Contact {
  id: string;
  nom: string;
  /** Type de lieu, quartier… */
  detail?: string;
  adresse?: string;
  telephone?: string;
  email?: string;
  site?: string;
  /** Lien interne : la fiche sur la carte, la page de l'acteur. */
  lien?: { href: string; libelle: string };
  exemple?: boolean;
}

/** Les contacts d'une famille d'acteurs, repliés sous le titre du canal. */
export default function ContactsCanal({
  titre,
  contacts,
  children,
  ouvert = false,
}: {
  titre: string;
  contacts?: Contact[];
  /** Contenu libre à la place (ou en plus) de la liste. */
  children?: React.ReactNode;
  ouvert?: boolean;
}) {
  return (
    <details open={ouvert} className="group rounded-3xl border border-sable bg-papier shadow-douce [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
        <span className="font-semibold text-encre">
          {titre}
          {contacts && <span className="ml-2 text-sm font-semibold text-encre-pale">{contacts.length}</span>}
        </span>
        <ChevronDown className="h-4 w-4 flex-shrink-0 text-encre-douce transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-sable px-5 py-4">
        {children}
        {contacts && contacts.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {contacts.map((c) => (
              <li key={c.id} className="flex flex-col gap-1.5 rounded-2xl bg-creme px-4 py-3 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-encre">{c.nom}</span>
                  {c.exemple && (
                    <span className="rounded-full bg-sable px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-encre-douce">Exemple</span>
                  )}
                </p>
                {c.detail && <p className="text-encre-douce">{c.detail}</p>}
                {c.adresse && (
                  <p className="flex items-start gap-1.5 text-encre-douce">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                    {c.adresse}
                  </p>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {c.telephone && (
                    <a href={`tel:${c.telephone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 font-semibold text-encre hover:text-coeur">
                      <Phone className="h-3.5 w-3.5" aria-hidden />
                      {c.telephone}
                    </a>
                  )}
                  {c.email && (
                    <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 break-all font-semibold text-encre hover:text-coeur">
                      <Mail className="h-3.5 w-3.5" aria-hidden />
                      {c.email}
                    </a>
                  )}
                  {c.site && (
                    <a href={c.site} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-encre-douce hover:text-coeur">
                      <Globe className="h-3.5 w-3.5" aria-hidden />
                      {domaine(c.site)}
                    </a>
                  )}
                  {c.lien && (
                    <Link href={c.lien.href} className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
                      <IconeCarte className="h-3.5 w-3.5" aria-hidden />
                      {c.lien.libelle}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
