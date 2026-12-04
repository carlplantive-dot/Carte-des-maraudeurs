import Link from "next/link";
import { ArrowRight, DoorOpen, Map, MapPin, TriangleAlert } from "lucide-react";
import Icone from "@/components/Icone";
import { BadgeEnCours } from "@/components/ui/Badges";
import { AIDES, aidesAction } from "@/lib/aides";
import { BOUTON_CONTOUR } from "@/lib/styles";
import { estFermeTemporairement, InstantParis, isEnCours, libellePlages, resumeJours } from "@/lib/time";
import { Maraude } from "@/types/maraude";

/** Ouvert maintenant d'abord, puis ouvert aujourd'hui, puis le reste. */
function rang(m: Maraude, instant: InstantParis): number {
  if (isEnCours(m, instant)) return 0;
  if (libellePlages(m, instant.jour) && !estFermeTemporairement(m, instant)) return 1;
  return 2;
}

/**
 * Les lieux d'accueil clés du quartier, en tête des pages d'orientation :
 * où aller, pour qui, ce que l'on y trouve.
 */
export default function LieuxCles({
  actions,
  instant,
  titre = "Les lieux d’accueil du quartier",
  intro = "Des portes où l’on peut entrer, se poser, se laver, manger, être écouté et accompagné.",
}: {
  actions: Maraude[];
  instant: InstantParis;
  titre?: string;
  intro?: string;
}) {
  const lieux = actions
    .filter((a) => a.lieu_cle)
    .sort((a, b) => rang(a, instant) - rang(b, instant) || a.nom.localeCompare(b.nom, "fr"));
  if (lieux.length === 0) return null;

  return (
    <section aria-labelledby="titre-lieux-cles">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-[#2F6F66]">
            <DoorOpen className="h-4 w-4" aria-hidden />
            S’orienter
          </p>
          <h2 id="titre-lieux-cles" className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {titre}
          </h2>
          <p className="mt-2 max-w-2xl text-encre-douce">{intro}</p>
        </div>
        <Link href="/carte?couche=accueil" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
          <Map className="h-4 w-4" aria-hidden />
          Sur la carte
        </Link>
      </div>
      <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
        {lieux.map((m) => {
          const enCours = isEnCours(m, instant);
          const ferme = estFermeTemporairement(m, instant);
          const aujourdhui = libellePlages(m, instant.jour);
          return (
            <li key={m.id}>
              <Link
                href={`/action/${m.id}`}
                className="group flex h-full flex-col gap-2 rounded-3xl border border-sable bg-papier p-5 shadow-douce transition hover:-translate-y-0.5 hover:border-[#4E958A]/60"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-semibold leading-tight text-encre group-hover:text-[#2F6F66]">{m.nom}</h3>
                  {enCours && <BadgeEnCours libelle="Ouvert" />}
                </div>
                <p className="text-sm text-encre-douce">{m.association}</p>
                <p className="text-sm font-semibold text-encre">
                  {ferme ? (
                    <span className="inline-flex items-center gap-1.5 text-coeur-fonce">
                      <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                      Fermé temporairement
                    </span>
                  ) : aujourdhui ? (
                    <>Aujourd’hui : {aujourdhui}</>
                  ) : (
                    <span className="text-encre-douce">Fermé aujourd’hui · ouvert {resumeJours(m.jours).toLowerCase()}</span>
                  )}
                </p>
                {m.public && <p className="line-clamp-2 text-sm text-encre-douce">Pour : {m.public}</p>}
                <p className="flex items-start gap-1.5 text-sm text-encre-pale">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                  {m.adresse}
                </p>
                <ul className="mt-auto flex flex-wrap gap-1 pt-2" aria-label="Ce que l’on trouve ici">
                  {aidesAction(m).map((a) => (
                    <li
                      key={a}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={{ background: AIDES[a].bg, color: AIDES[a].color }}
                    >
                      <Icone nom={AIDES[a].icone} className="h-3 w-3" />
                      {AIDES[a].court}
                    </li>
                  ))}
                </ul>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#2F6F66]">
                  Voir la fiche
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
