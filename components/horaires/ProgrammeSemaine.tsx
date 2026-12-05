"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Map as IconeCarte } from "lucide-react";
import Icone from "@/components/Icone";
import CarteAction from "@/components/ui/CarteAction";
import { useMaintenant } from "@/lib/client/hooks";
import { ALL_CATEGORIES, CATEGORIES, Categorie, categoriesAction } from "@/lib/categories";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours, JOURS, plagesDuJour } from "@/lib/time";
import { puce } from "@/lib/styles";
import { Jour, Maraude } from "@/types/maraude";

const MOMENTS = [
  { id: "matin", titre: "Matin et midi", test: (m: number) => m < 14 * 60 },
  { id: "apres-midi", titre: "Après-midi", test: (m: number) => m >= 14 * 60 && m < 18 * 60 },
  { id: "soir", titre: "Soir et nuit", test: (m: number) => m >= 18 * 60 },
] as const;

function minutesDebut(a: Maraude, jour: Jour): number | null {
  // Lieux aux horaires jour par jour : l'heure d'ouverture de ce jour-là.
  if (a.plages) return plagesDuJour(a, jour)[0]?.[0] ?? null;
  if (!a.horaire_debut) return null;
  const [h, m] = a.horaire_debut.split(":").map(Number);
  return h * 60 + (m || 0);
}

interface Props {
  actions: Maraude[];
  jourInitial: Jour;
  mois: number;
}

export default function ProgrammeSemaine({ actions, jourInitial, mois }: Props) {
  const [jour, setJour] = useState<Jour>(jourInitial);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const maintenant = useMaintenant();
  const instant = useMemo(() => (maintenant ? instantParis(new Date(maintenant)) : null), [maintenant]);

  const parJour = useMemo(() => {
    const r = new Map<Jour, Maraude[]>();
    for (const j of JOURS) r.set(j, actions.filter((a) => aLieuLe(a, j, mois)).sort(compareHoraire));
    return r;
  }, [actions, mois]);

  const duJour = (parJour.get(jour) ?? []).filter((a) => categories.length === 0 || categoriesAction(a).some((c) => categories.includes(c)));
  const groupes = [
    ...MOMENTS.map((m) => ({
      id: m.id,
      titre: m.titre,
      actions: duJour.filter((a) => {
        const d = minutesDebut(a, jour);
        return d !== null && m.test(d);
      }),
    })),
    { id: "a-preciser", titre: "Horaires à préciser", actions: duJour.filter((a) => minutesDebut(a, jour) === null) },
  ].filter((g) => g.actions.length > 0);

  const horsSaison = actions.filter((a) => a.jours.includes(jour) && !aLieuLe(a, jour, mois)).length;
  const estAujourdhui = instant?.jour === jour;

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 border-b border-sable bg-creme/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="sans-barre -mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Jour de la semaine">
          {JOURS.map((j) => {
            const actif = j === jour;
            const nombre = parJour.get(j)?.length ?? 0;
            return (
              <button
                key={j}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => setJour(j)}
                className={`flex flex-shrink-0 flex-col items-center rounded-2xl border px-3.5 py-1.5 transition-colors sm:px-4 sm:py-2 lg:flex-1 ${
                  actif ? "border-encre bg-encre text-white" : "border-sable bg-papier text-encre hover:border-or"
                }`}
              >
                <span className="text-sm font-bold">
                  {j}
                  {instant?.jour === j && <span className={actif ? "text-or" : "text-coeur"}> •</span>}
                </span>
                <span className={`text-xs ${actif ? "text-white/70" : "text-encre-pale"}`}>{nombre} actions</span>
              </button>
            );
          })}
        </div>
        <div className="sans-barre -mx-1 mt-3 flex items-center gap-1.5 overflow-x-auto px-1">
          {ALL_CATEGORIES.map((c) => {
            const actif = categories.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={actif}
                onClick={() => setCategories((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c]))}
                className={`${puce(actif)} flex-shrink-0 px-3 py-1.5 text-[13px]`}
              >
                <span style={{ color: actif ? "#fff" : CATEGORIES[c].color }}>
                  <Icone nom={CATEGORIES[c].icone} className="h-3.5 w-3.5" />
                </span>
                {c}
              </button>
            );
          })}
          {/* Sur ordinateur, le lien vers la carte se range au bout des catégories. */}
          <Link
            href={`/carte?jour=${jour}`}
            className="ml-auto hidden flex-shrink-0 items-center gap-1.5 rounded-full border border-sable-fonce bg-papier px-3 py-1.5 text-[13px] font-semibold text-encre hover:border-or hover:bg-or-pale lg:inline-flex"
          >
            <IconeCarte className="h-3.5 w-3.5 text-coeur" aria-hidden />
            Voir {estAujourdhui ? "aujourd’hui" : `le ${jour.toLowerCase()}`} sur la carte
          </Link>
        </div>
      </div>

      <div className="mt-4 flex justify-end lg:hidden">
        <Link
          href={`/carte?jour=${jour}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-sable-fonce bg-papier px-4 py-2 text-sm font-semibold text-encre hover:border-or hover:bg-or-pale"
        >
          <IconeCarte className="h-4 w-4 text-coeur" aria-hidden />
          Voir {estAujourdhui ? "aujourd’hui" : `le ${jour.toLowerCase()}`} sur la carte
        </Link>
      </div>

      <div className="mt-4 flex flex-col gap-10 lg:mt-6" role="tabpanel">
        {groupes.length === 0 && (
          <p className="rounded-2xl border border-dashed border-sable-fonce p-8 text-center text-encre-douce">
            Aucune action ne correspond pour ce {jour.toLowerCase()}.
          </p>
        )}
        {groupes.map((g) => (
          <section key={g.id} aria-labelledby={`moment-${g.id}`}>
            <h2 id={`moment-${g.id}`} className="flex items-baseline gap-3 font-display text-2xl font-semibold">
              {g.titre}
              <span className="font-sans text-sm font-semibold text-encre-pale">{g.actions.length}</span>
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {g.actions.map((a) => (
                <li key={a.id}>
                  <CarteAction
                    action={a}
                    avecJours={false}
                    jour={jour}
                    statut={
                      estAujourdhui && instant
                        ? isEnCours(a, instant)
                          ? "en-cours"
                          : commenceBientot(a, instant)
                            ? "bientot"
                            : null
                        : null
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {horsSaison > 0 && (
          <p className="text-sm text-encre-pale">
            {horsSaison} action{horsSaison > 1 ? "s" : ""} saisonnière{horsSaison > 1 ? "s" : ""} reprendr
            {horsSaison > 1 ? "ont" : "a"} plus tard dans l’année.
          </p>
        )}
      </div>
    </div>
  );
}
