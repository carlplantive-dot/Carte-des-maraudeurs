"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Church, Mail, Map as IconeCarte, MapPin, Phone, Search } from "lucide-react";
import { SourceInfo } from "@/components/ui/SourceFiche";
import { domaine, formatTelephone } from "@/lib/contact";
import { normaliser } from "@/lib/format";

export interface ParoisseListe {
  id: string;
  nom: string;
  quartier: string;
  adresse: string;
  presentation: string;
  telephone?: string;
  email?: string;
  site_web?: string;
  actions: { id: number; nom: string; quand: string }[];
}

/** Les quartiers des paroisses, regroupés en secteurs pour les filtres. */
const SECTEURS: { nom: string; quartiers: string[] }[] = [
  { nom: "Les Halles", quartiers: ["Les Halles", "Louvre", "Saint-Honoré", "Bourse", "Bonne-Nouvelle"] },
  { nom: "Châtelet", quartiers: ["Châtelet", "Hôtel de Ville", "Beaubourg"] },
  { nom: "Le Marais", quartiers: ["Marais", "Haut Marais", "Saint-Paul", "Temple", "Arts-et-Métiers"] },
  { nom: "Les îles", quartiers: ["Île de la Cité", "Île Saint-Louis"] },
  { nom: "Rive gauche", quartiers: ["Quartier latin", "Montagne Sainte-Geneviève", "Saint-Germain", "Saint-Sulpice"] },
];

const PREMIERES = 5;

interface Props {
  paroisses: ParoisseListe[];
  source: { source: string; url: string; verifieLe: string; validite?: string };
}

export default function ListeParoisses({ paroisses, source }: Props) {
  const [q, setQ] = useState("");
  const [secteur, setSecteur] = useState<string | null>(null);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [toutes, setToutes] = useState(false);

  // Un lien vers /paroisses#saint-eustache ouvre cette paroisse.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || !paroisses.some((p) => p.id === id)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'ancre n'existe qu'au chargement, dans le navigateur
    setOuverte(id);
    setToutes(true);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [paroisses]);

  const filtrees = useMemo(() => {
    const termes = normaliser(q).split(/\s+/).filter(Boolean);
    const quartiers = secteur ? SECTEURS.find((s) => s.nom === secteur)?.quartiers ?? [] : null;
    return paroisses.filter((p) => {
      if (quartiers && !quartiers.includes(p.quartier)) return false;
      const texte = normaliser(`${p.nom} ${p.quartier} ${p.adresse} ${p.actions.map((a) => a.nom).join(" ")}`);
      return termes.every((t) => texte.includes(t));
    });
  }, [paroisses, q, secteur]);

  const recherche = q.trim() !== "" || secteur !== null;
  const visibles = recherche || toutes ? filtrees : filtrees.slice(0, PREMIERES);

  return (
    <>
      <div className="flex flex-col gap-3 px-4 pt-[18px] sm:px-0">
        <label className="flex h-12 items-center gap-2.5 rounded-full border border-sable-fonce bg-papier px-3.5 text-encre-douce focus-within:border-or focus-within:ring-4 focus-within:ring-or/25">
          <Search className="h-5 w-5 flex-shrink-0" aria-hidden />
          <span className="sr-only">Chercher une paroisse</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Une paroisse, une rue…"
            className="min-w-0 flex-1 bg-transparent text-base text-encre placeholder:text-encre-pale focus:outline-none"
          />
        </label>
        <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Secteurs">
          {[null, ...SECTEURS.map((s) => s.nom)].map((nom) => {
            const actif = secteur === nom;
            return (
              <button
                key={nom ?? "toutes"}
                type="button"
                aria-pressed={actif}
                onClick={() => setSecteur(nom)}
                className={`h-[38px] flex-shrink-0 rounded-full px-3.5 text-sm transition-colors ${
                  actif ? "bg-encre font-bold text-white" : "border border-sable-fonce bg-papier font-semibold text-encre hover:border-or"
                }`}
              >
                {nom ?? "Toutes"}
              </button>
            );
          })}
        </div>
      </div>

      <section className="px-4 pt-5 sm:px-0" aria-label="Les paroisses">
        <p className="sr-only" aria-live="polite">
          {filtrees.length} paroisse{filtrees.length > 1 ? "s" : ""}
        </p>
        {visibles.length === 0 ? (
          <p className="rounded-[20px] border border-sable bg-papier px-4 py-6 text-center text-[15px] text-encre-douce">
            Aucune paroisse ne correspond à votre recherche.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-[20px] border border-sable bg-papier">
            {visibles.map((p, i) => {
              const ouvert = ouverte === p.id;
              const derniere = i === visibles.length - 1;
              return (
                <li key={p.id} id={p.id} className={`scroll-mt-24 ${derniere ? "" : "border-b border-sable"} ${ouvert ? "bg-[#FFFCF6]" : ""}`}>
                  <button
                    type="button"
                    aria-expanded={ouvert}
                    aria-controls={`detail-${p.id}`}
                    onClick={() => setOuverte(ouvert ? null : p.id)}
                    className={`flex w-full items-center gap-3 px-3.5 text-left text-encre ${ouvert ? "pb-2 pt-3" : "py-3 hover:bg-creme"}`}
                  >
                    <span
                      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${
                        ouvert ? "bg-paroisse text-white" : "bg-paroisse-pale text-paroisse"
                      }`}
                    >
                      <Church className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-base font-bold">{p.nom}</span>
                      <span className="text-sm text-encre-douce">
                        {p.quartier}
                        {p.actions.length > 0 && ` · ${p.actions.length} action${p.actions.length > 1 ? "s" : ""}`}
                      </span>
                    </span>
                    <ChevronDown className={`h-5 w-5 flex-shrink-0 text-encre-douce transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {ouvert && (
                    <div id={`detail-${p.id}`} className="flex flex-col gap-3 pb-3.5 pl-3.5 pr-3.5 pt-1 sm:pl-[66px]">
                      <p className="text-[15px] leading-relaxed text-encre-douce">{p.presentation}</p>
                      {p.actions.length > 0 && (
                        <ul className="flex flex-col gap-2 text-[15px]">
                          {p.actions.map((a) => (
                            <li key={a.id}>
                              <Link href={`/action/${a.id}`} className="group flex flex-wrap justify-between gap-x-2">
                                <span className="font-semibold text-encre group-hover:text-coeur">{a.nom}</span>
                                <span className="text-encre-douce">{a.quand}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex flex-col gap-1.5 text-[15px]">
                        <p className="flex items-start gap-2.5 text-encre">
                          <MapPin className="mt-[3px] h-4 w-4 flex-shrink-0 text-or-fonce" aria-hidden />
                          {p.adresse}
                        </p>
                        {p.telephone && (
                          <p className="flex items-start gap-2.5 font-semibold text-encre">
                            <Phone className="mt-[3px] h-4 w-4 flex-shrink-0 text-or-fonce" aria-hidden />
                            {formatTelephone(p.telephone)}
                          </p>
                        )}
                        {p.email && (
                          <a href={`mailto:${p.email}`} className="flex items-start gap-2.5 break-all font-semibold text-encre hover:text-coeur">
                            <Mail className="mt-[3px] h-4 w-4 flex-shrink-0 text-or-fonce" aria-hidden />
                            {p.email}
                          </a>
                        )}
                      </div>
                      <div className="mt-1 grid grid-cols-3 gap-1.5">
                        {p.telephone && (
                          <a
                            href={`tel:${p.telephone.replace(/[^\d+]/g, "")}`}
                            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-paroisse text-sm font-bold text-white hover:bg-paroisse-fonce"
                          >
                            <Phone className="h-4 w-4" aria-hidden />
                            Appeler
                          </a>
                        )}
                        {p.site_web && (
                          <a
                            href={p.site_web}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={domaine(p.site_web)}
                            className="flex h-11 items-center justify-center rounded-xl border border-sable-fonce bg-papier text-sm font-bold text-encre hover:border-or"
                          >
                            Site
                          </a>
                        )}
                        <Link
                          href={`/carte?paroisse=${p.id}`}
                          className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-sable-fonce bg-papier text-sm font-bold text-encre hover:border-or"
                        >
                          <IconeCarte className="h-4 w-4" aria-hidden />
                          Carte
                        </Link>
                      </div>
                      <SourceInfo source={source.source} url={source.url} verifieLe={source.verifieLe} validite={source.validite} className="mt-1" />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!recherche && !toutes && filtrees.length > PREMIERES && (
          <button type="button" onClick={() => setToutes(true)} className="mt-2.5 block w-full py-1 text-center text-[15px] font-bold text-coeur hover:underline">
            Voir les {filtrees.length} paroisses
          </button>
        )}
      </section>
    </>
  );
}
