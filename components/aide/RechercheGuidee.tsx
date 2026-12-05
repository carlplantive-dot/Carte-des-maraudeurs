"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Sun, Sparkles } from "lucide-react";
import Icone from "@/components/Icone";
import { AIDES } from "@/lib/aides";
import { JOURS } from "@/lib/time";
import { Aide, Jour } from "@/types/maraude";

/** Les besoins, dans l'ordre où on les cherche le plus souvent. */
const BESOINS: Aide[] = ["repas", "abri", "douche", "vetements", "ecoute", "social", "sante", "addictions", "numerique"];

type Quand = "maintenant" | "aujourdhui" | "tout" | Jour;

/** L'adresse de la carte, avec les réponses déjà posées en filtres. */
function adresse(aides: Aide[], quand: Quand): string {
  const p = new URLSearchParams();
  if (aides.length > 0) p.set("aide", aides.join(","));
  if (quand === "maintenant" || quand === "aujourdhui") p.set("quand", quand);
  else if (quand !== "tout") p.set("jour", quand);
  // On arrive sur la carte, les filtres déjà posés.
  p.set("vue", "carte");
  return `/carte?${p.toString()}`;
}

/**
 * « Trouver une aide » : deux questions très simples, une par écran, qui
 * posent les filtres de la liste avant de l'ouvrir. Chaque question peut être
 * passée ; la liste reste modifiable ensuite.
 */
export default function RechercheGuidee({ jourDuJour }: { jourDuJour: Jour }) {
  const router = useRouter();
  const [etape, setEtape] = useState<1 | 2>(1);
  const [aides, setAides] = useState<Aide[]>([]);
  const [autreJour, setAutreJour] = useState(false);
  const bloc = useRef<HTMLElement>(null);
  const premierAffichage = useRef(true);

  // En changeant de question, on remonte à son titre (sur téléphone, il était sorti de l'écran).
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    const el = bloc.current;
    if (el && el.getBoundingClientRect().top < 72) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [etape]);

  const basculer = (a: Aide) => setAides((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]));
  const aller = (quand: Quand) => router.push(adresse(aides, quand));

  return (
    <section ref={bloc} aria-labelledby="titre-question" className="scroll-mt-20 rounded-[1.75rem] border border-sable bg-papier p-3.5 shadow-douce sm:rounded-[2rem] sm:p-8 lg:px-8 lg:py-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-encre-douce">Question {etape} sur 2</p>
        <div className="flex gap-1.5" aria-hidden>
          <span className={`h-1.5 w-8 rounded-full ${etape >= 1 ? "bg-or" : "bg-sable"}`} />
          <span className={`h-1.5 w-8 rounded-full ${etape >= 2 ? "bg-or" : "bg-sable"}`} />
        </div>
      </div>

      {etape === 1 ? (
        <div className="animate-apparition">
          <h2 id="titre-question" className="mt-2 font-display text-[1.4rem] font-bold leading-tight tracking-tight sm:mt-3 sm:text-3xl sm:font-semibold lg:mt-2 lg:text-[1.75rem]">
            De quoi avez-vous besoin ?
          </h2>
          <p className="mt-0.5 text-sm text-encre-douce sm:mt-1 sm:text-base">Plusieurs choix possibles.</p>
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-2.5 lg:mt-4">
            {BESOINS.map((a) => {
              const actif = aides.includes(a);
              return (
                <li key={a}>
                  <button
                    type="button"
                    aria-pressed={actif}
                    aria-label={AIDES[a].libelle}
                    onClick={() => basculer(a)}
                    className={`relative flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border-2 px-1.5 py-2 text-center transition sm:flex-row sm:gap-3 sm:p-3 sm:text-left lg:py-2 ${
                      actif ? "border-encre bg-creme" : "border-sable bg-papier hover:border-or"
                    }`}
                  >
                    <span
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
                      style={{ background: AIDES[a].bg, color: AIDES[a].color }}
                    >
                      <Icone nom={AIDES[a].icone} className="h-5 w-5" />
                    </span>
                    <span className="text-[14px] font-semibold leading-tight text-encre sm:text-[15px]">
                      <span className="sm:hidden">{AIDES[a].court}</span>
                      <span className="hidden sm:inline">{AIDES[a].libelle}</span>
                    </span>
                    {actif && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-encre text-white">
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-6 lg:mt-4">
            <button
              type="button"
              onClick={() => setEtape(2)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-encre px-6 py-3 font-bold text-white transition-colors hover:bg-encre-douce sm:w-auto sm:py-3.5"
            >
              {aides.length > 0 ? "Continuer" : "Tout voir, sans choisir"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
            {aides.length > 0 && (
              <button type="button" onClick={() => setAides([])} className="text-sm font-semibold text-encre-douce hover:text-coeur">
                Effacer
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="animate-apparition">
          <h2 id="titre-question" className="mt-2.5 font-display text-[1.6rem] font-bold leading-tight tracking-tight sm:mt-3 sm:text-3xl sm:font-semibold lg:mt-2 lg:text-[1.75rem]">
            Quand ?
          </h2>
          <p className="mt-1 text-encre-douce">
            {aides.length > 0 ? `Pour : ${aides.map((a) => AIDES[a].court.toLowerCase()).join(", ")}.` : "Pour tous les besoins."}
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-2.5 lg:mt-4">
            <li>
              <ChoixQuand icone={<Clock className="h-5 w-5" aria-hidden />} titre="Maintenant" detail="Ce qui est ouvert en ce moment" onClick={() => aller("maintenant")} />
            </li>
            <li>
              <ChoixQuand
                icone={<Sun className="h-5 w-5" aria-hidden />}
                titre="Aujourd’hui"
                detail={`Tout ce qui a lieu ce ${jourDuJour.toLowerCase()}`}
                onClick={() => aller("aujourdhui")}
              />
            </li>
            <li>
              <ChoixQuand
                icone={<CalendarDays className="h-5 w-5" aria-hidden />}
                titre="Un autre jour"
                detail="Choisir le jour de la semaine"
                actif={autreJour}
                onClick={() => setAutreJour((v) => !v)}
              />
            </li>
            <li>
              <ChoixQuand icone={<Sparkles className="h-5 w-5" aria-hidden />} titre="Peu importe" detail="Toute la semaine" onClick={() => aller("tout")} />
            </li>
          </ul>
          {autreJour && (
            <div className="animate-apparition mt-4 flex flex-wrap gap-2" role="group" aria-label="Quel jour ?">
              {JOURS.map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => aller(j)}
                  className="rounded-full border border-sable-fonce bg-papier px-4 py-2 text-sm font-semibold text-encre hover:border-or hover:bg-or-pale"
                >
                  {j}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setEtape(1)}
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-encre-douce hover:text-coeur"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Revenir au besoin
          </button>
        </div>
      )}

    </section>
  );
}

function ChoixQuand({
  icone,
  titre,
  detail,
  actif = false,
  onClick,
}: {
  icone: React.ReactNode;
  titre: string;
  detail: string;
  actif?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={titre === "Un autre jour" ? actif : undefined}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition sm:p-4 ${
        actif ? "border-encre bg-creme" : "border-sable bg-papier hover:border-or"
      }`}
    >
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-or-pale text-or-fonce">{icone}</span>
      <span>
        <span className="block text-[17px] font-semibold leading-tight text-encre sm:text-lg">{titre}</span>
        <span className="block text-sm text-encre-douce">{detail}</span>
      </span>
    </button>
  );
}
