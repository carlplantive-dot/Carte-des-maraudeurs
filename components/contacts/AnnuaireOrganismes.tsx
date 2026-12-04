"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Globe, HandHeart, Map as IconeCarte, Search } from "lucide-react";
import Icone from "@/components/Icone";
import MoyensContact from "@/components/ui/MoyensContact";
import { CATEGORIES, Categorie } from "@/lib/categories";
import { domaine } from "@/lib/contact";
import { normaliser } from "@/lib/format";
import { lienCarteOrganisme } from "@/lib/organismes";
import { CHAMP } from "@/lib/styles";

export interface Organisme {
  nom: string;
  categories: Categorie[];
  contacts: string;
  sites: string[];
  benevole?: string;
  actions: { id: number; nom: string; quand: string }[];
}

export default function AnnuaireOrganismes({ organismes }: { organismes: Organisme[] }) {
  const [q, setQ] = useState("");
  const filtres = useMemo(() => {
    const termes = normaliser(q).split(/\s+/).filter(Boolean);
    if (termes.length === 0) return organismes;
    return organismes.filter((o) => {
      const texte = normaliser(`${o.nom} ${o.categories.join(" ")} ${o.actions.map((a) => a.nom).join(" ")}`);
      return termes.every((t) => texte.includes(t));
    });
  }, [q, organismes]);

  return (
    <div>
      <label className="relative block max-w-md">
        <span className="sr-only">Rechercher un organisme</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-encre-pale" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher : Emmaüs, repas, vestiaire…"
          className={`${CHAMP} pl-10`}
        />
      </label>
      <p className="mt-3 text-sm text-encre-pale" aria-live="polite">
        {filtres.length} organisme{filtres.length > 1 ? "s" : ""}
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtres.map((o) => (
          <li key={o.nom} className="flex flex-col gap-3 rounded-3xl border border-sable bg-papier p-5 shadow-douce">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-xl font-semibold leading-tight">{o.nom}</h3>
              <span className="flex flex-shrink-0 gap-1">
                {o.categories.map((c) => (
                  <span
                    key={c}
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{ background: CATEGORIES[c].bg, color: CATEGORIES[c].color }}
                    title={CATEGORIES[c].label}
                  >
                    <Icone nom={CATEGORIES[c].icone} className="h-3.5 w-3.5" />
                  </span>
                ))}
              </span>
            </div>
            <ul className="flex flex-col gap-1 text-sm">
              {o.actions.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link href={`/action/${a.id}`} className="group flex flex-wrap gap-x-2">
                    <span className="font-semibold text-encre group-hover:text-coeur">{a.nom}</span>
                    <span className="text-encre-douce">{a.quand}</span>
                  </Link>
                </li>
              ))}
              {o.actions.length > 4 && <li className="text-encre-pale">et {o.actions.length - 4} autres actions</li>}
            </ul>
            <Link
              href={lienCarteOrganisme(o.nom)}
              className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-coeur hover:underline"
            >
              <IconeCarte className="h-3.5 w-3.5" aria-hidden />
              {o.actions.length > 1 ? `Voir ses ${o.actions.length} actions sur la carte` : "Voir sur la carte"}
            </Link>
            <MoyensContact contact={o.contacts} />
            {(o.sites.length > 0 || o.benevole) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {o.sites.slice(0, 2).map((s) => (
                  <a key={s} href={s} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-encre-douce hover:text-coeur">
                    <Globe className="h-3.5 w-3.5" aria-hidden />
                    {domaine(s)}
                  </a>
                ))}
                {o.benevole && (
                  <a href={o.benevole} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
                    <HandHeart className="h-3.5 w-3.5" aria-hidden />
                    Devenir bénévole
                  </a>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
