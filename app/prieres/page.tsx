import type { Metadata } from "next";
import { Bougie } from "@/components/Icone";
import MurIntentions from "@/components/communaute/MurIntentions";
import AvisDemo from "@/components/ui/AvisDemo";
import { listerIntentionsPubliques } from "@/lib/communaute";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Déposer une intention de prière",
  description:
    "Croyant ou non, confiez une pensée, un prénom, une intention pour le cœur de Paris et ceux qui y vivent dehors. Une bougie s’allume, et d’autres prient avec vous.",
};

export default async function PagePrieres() {
  const initial = await listerIntentionsPubliques();
  return (
    <>
      <header className="relative overflow-hidden bg-encre text-white">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(40%_60%_at_80%_45%,rgb(238_186_74/0.32),transparent_70%),radial-gradient(35%_55%_at_10%_100%,rgb(201_36_44/0.2),transparent_70%)]"
        />
        <div className="relative mx-auto grid grid-cols-1 max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-[1fr_auto]">
          <div className="animate-apparition">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-or">Prières</p>
            <h1 className="mt-3 max-w-2xl text-balance font-display text-[2.4rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Déposer une intention de prière
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/75">
              Croyant ou non, confiez ici une pensée, un prénom, une intention pour le quartier et ceux qui y vivent
              dehors. Une bougie s’allume, et d’autres prient avec vous.
            </p>
            <blockquote className="mt-8 max-w-xl border-l-2 border-or pl-4">
              <p className="font-display text-lg italic leading-relaxed text-white/90">
                « Venez à moi, vous tous qui peinez sous le poids du fardeau, et moi, je vous procurerai le repos. »
              </p>
              <footer className="mt-1 text-sm text-white/55">Évangile selon saint Matthieu, 11, 28</footer>
            </blockquote>
          </div>
          <div className="hidden justify-center gap-6 md:flex" aria-hidden>
            <Bougie className="h-40 w-auto translate-y-6" />
            <Bougie className="h-56 w-auto" />
            <Bougie className="h-36 w-auto translate-y-10" />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6">
        <AvisDemo persistant={store.infos().persistant} />
        <MurIntentions initial={initial} />

        <aside className="mx-auto mt-10 max-w-2xl rounded-[2rem] border border-or/40 bg-or-pale px-6 py-8 text-center sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-or-fonce">La prière de Cœur de Paris</p>
          <p className="mt-4 font-display text-xl italic leading-relaxed text-encre">
            Seigneur Jésus, toi qui n’avais pas où reposer la tête, veille sur ceux qui dormiront dehors cette nuit.
            Donne-nous des yeux pour voir, des mains pour servir et un cœur pour accueillir. Que le cœur de Paris soit
            une maison pour chacun. Amen.
          </p>
        </aside>
      </div>
    </>
  );
}
