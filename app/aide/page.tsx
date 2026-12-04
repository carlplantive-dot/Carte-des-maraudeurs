import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, LifeBuoy, Megaphone, Phone, Store } from "lucide-react";
import Icone from "@/components/Icone";
import CarteAction from "@/components/ui/CarteAction";
import LieuxCles from "@/components/accueil/LieuxCles";
import { ALL_CATEGORIES, CATEGORIES, categoriesAction } from "@/lib/categories";
import { getActionsCoeur } from "@/lib/initiatives";
import { BOUTON_COEUR } from "@/lib/styles";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours } from "@/lib/time";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "J’ai besoin d’aide",
  description: "Manger, dormir à l’abri, se laver, se soigner, parler : ce qui est ouvert aujourd’hui au cœur de Paris.",
};

export default async function PageAide() {
  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  const duJour = actions.filter((a) => aLieuLe(a, instant.jour, instant.mois)).sort(compareHoraire);
  const parCategorie = ALL_CATEGORIES.map((c) => ({ c, liste: duJour.filter((a) => categoriesAction(a).includes(c)) })).filter(
    (g) => g.liste.length > 0
  );

  return (
    <>
      <header className="border-b border-sable bg-gradient-to-b from-or-pale to-creme">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="inline-flex items-center gap-2 rounded-full border border-or/40 bg-papier/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-coeur">
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
            J’ai besoin d’aide
          </p>
          <h1 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Vous n’êtes pas seul.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-encre-douce">
            Voici ce qui est ouvert aujourd’hui, {instant.jour.toLowerCase()}, au cœur de Paris : des repas, des
            vêtements, des douches, des soins, des personnes pour parler. C’est gratuit et sans condition.
          </p>

          <div className="mt-8 rounded-3xl bg-coeur p-5 text-white shadow-chaude sm:p-6">
            <p className="font-display text-xl font-semibold">En danger, malade, ou dehors par grand froid ?</p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { n: "115", t: "Pour être mis à l’abri" },
                { n: "15", t: "Pour être soigné en urgence" },
                { n: "112", t: "Depuis n’importe quel téléphone" },
              ].map((u) => (
                <a key={u.n} href={`tel:${u.n}`} className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 hover:bg-white/25">
                  <Phone className="h-5 w-5 flex-shrink-0" aria-hidden />
                  <span>
                    <span className="block text-2xl font-bold leading-none">{u.n}</span>
                    <span className="text-sm text-white/85">{u.t}</span>
                  </span>
                </a>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/85">Appels gratuits, même sans crédit.</p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-12 sm:px-6">
        <LieuxCles
          actions={actions}
          instant={instant}
          titre="Où aller ?"
          intro="Les lieux d’accueil du quartier : on peut y entrer, se poser, se laver, manger, parler et être accompagné dans ses démarches."
        />
        <section aria-labelledby="titre-besoins">
          <h2 id="titre-besoins" className="font-display text-3xl font-semibold">
            De quoi avez-vous besoin ?
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {ALL_CATEGORIES.map((c) => (
              <li key={c}>
                <Link
                  href={`/carte?categorie=${encodeURIComponent(c)}&quand=aujourdhui`}
                  className="flex h-full flex-col items-start gap-3 rounded-3xl border border-sable bg-papier p-4 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: CATEGORIES[c].bg, color: CATEGORIES[c].color }}>
                    <Icone nom={CATEGORIES[c].icone} className="h-6 w-6" />
                  </span>
                  <span className="text-lg font-semibold leading-tight">{CATEGORIES[c].besoin}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/commerces"
                className="flex h-full flex-col items-start gap-3 rounded-3xl border border-sable bg-papier p-4 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-or-pale text-or-fonce">
                  <Store className="h-6 w-6" aria-hidden />
                </span>
                <span className="text-lg font-semibold leading-tight">De l’eau, des toilettes, recharger mon téléphone</span>
              </Link>
            </li>
          </ul>
        </section>

        <section aria-labelledby="titre-aujourdhui">
          <h2 id="titre-aujourdhui" className="font-display text-3xl font-semibold">
            Ouvert aujourd’hui
          </h2>
          {parCategorie.length === 0 && (
            <p className="mt-4 text-encre-douce">
              Aucune action inscrite aujourd’hui. Appelez le 115 ou consultez{" "}
              <a href="https://soliguide.fr" target="_blank" rel="noopener noreferrer" className="font-semibold text-coeur hover:underline">
                Soliguide
              </a>
              .
            </p>
          )}
          <div className="mt-6 flex flex-col gap-10">
            {parCategorie.map(({ c, liste }) => (
              <section key={c} aria-labelledby={`aide-${c}`}>
                <h3 id={`aide-${c}`} className="flex items-center gap-2 text-lg font-bold" style={{ color: CATEGORIES[c].color }}>
                  <Icone nom={CATEGORIES[c].icone} className="h-5 w-5" />
                  {CATEGORIES[c].besoin}
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {liste.map((a) => (
                    <li key={a.id}>
                      <CarteAction
                        action={a}
                        avecJours={false}
                        statut={isEnCours(a, instant) ? "en-cours" : commenceBientot(a, instant) ? "bientot" : null}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-sable bg-papier p-6 shadow-douce">
            <Megaphone className="h-8 w-8 text-coeur" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold">Dites-nous ce qu’il vous faut</h2>
            <p className="mt-2 leading-relaxed text-encre-douce">
              Vous pouvez signaler votre besoin : les maraudes du quartier le voient et peuvent venir vers vous.
            </p>
            <Link href="/signaler" className={`${BOUTON_COEUR} mt-5`}>
              Signaler mon besoin
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="rounded-3xl border border-sable bg-papier p-6 shadow-douce">
            <LifeBuoy className="h-8 w-8 text-or-fonce" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold">Ailleurs en France</h2>
            <p className="mt-2 leading-relaxed text-encre-douce">
              Soliguide recense les lieux où manger, se laver, se soigner ou se domicilier, partout en France.
            </p>
            <a href="https://soliguide.fr" target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 font-bold text-coeur hover:underline">
              Ouvrir Soliguide
              <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
