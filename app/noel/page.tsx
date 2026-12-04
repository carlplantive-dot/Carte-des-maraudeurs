import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarHeart, Clock, Gift, MapPin, MessagesSquare, Star, Store } from "lucide-react";
import InscriptionNoel from "@/components/noel/InscriptionNoel";
import Neige from "@/components/noel/Neige";
import AvisDemo from "@/components/ui/AvisDemo";
import { NOEL, compteARebours, dateNoelEnLettres, joursAvantNoel, prochainNoel, titreNoelInsecable } from "@/data/noel";
import { compterInscriptionsNoel } from "@/lib/communaute";
import { store } from "@/lib/store";
import { instantParis } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Le Noël des sans-abris",
  description:
    "Chaque hiver, Cœur de Paris organise le Noël des sans-abris : un repas de fête, un vestiaire chaud, des soins, des cadeaux et des chants au cœur de Paris. Venez aider, donner, chanter.",
};

export default async function PageNoel() {
  const instant = instantParis();
  const { date } = prochainNoel(instant.annee, instant.mois, instant.quantieme);
  const jours = joursAvantNoel(instant.annee, instant.mois, instant.quantieme);
  const compteurs = await compterInscriptionsNoel();

  return (
    <div className="bg-nuit text-white">
      {/* ── Ouverture ─────────────────────────────────────────────────── */}
      <header className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_30%,rgb(238_186_74/0.25),transparent_70%),radial-gradient(40%_50%_at_100%_100%,rgb(201_36_44/0.25),transparent_70%)]"
        />
        <Neige />
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-16 pt-10 text-center sm:px-6 sm:pt-14">
          <div className="w-52 rounded-full bg-white p-3 shadow-[0_0_90px_rgb(238_186_74/0.5)] sm:w-64">
            <Image
              src="/brand/noel-des-sans-abris.webp"
              alt="Logo du Noël des sans-abris : une maison, un cœur et deux mains ouvertes"
              width={600}
              height={600}
              priority
              sizes="(min-width: 640px) 256px, 208px"
              className="h-auto w-full rounded-full"
            />
          </div>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-or/40 bg-white/5 px-4 py-1.5 text-sm font-bold uppercase tracking-[0.18em] text-or">
            <Star className="h-3.5 w-3.5 fill-or" aria-hidden />
            Chaque hiver · {compteARebours(jours)}
          </p>
          <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
            {titreNoelInsecable()[0]} <span className="whitespace-nowrap">{titreNoelInsecable()[1]}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-nuit-pale sm:text-xl">
            Un jour pour que chacun soit attendu, servi à table et fêté. Un repas de fête, un vestiaire chaud, des soins,
            des cadeaux et des chants, au cœur de Paris.
          </p>
          <dl className="mt-8 grid grid-cols-1 w-full max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { icone: CalendarHeart, t: "Date", v: dateNoelEnLettres(date) },
              { icone: Clock, t: "Horaires", v: NOEL.horaires },
              { icone: MapPin, t: "Lieu", v: NOEL.lieu },
            ].map(({ icone: IconeInfo, t, v }) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
                <dt className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-or">
                  <IconeInfo className="h-3.5 w-3.5" aria-hidden />
                  {t}
                </dt>
                <dd className="mt-1 font-semibold first-letter:uppercase">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 max-w-xl text-sm text-nuit-pale/80">{NOEL.precisionLieu}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#participer" className="inline-flex items-center justify-center gap-2 rounded-full bg-or px-7 py-4 font-bold text-nuit hover:bg-or-vif">
              <Star className="h-4 w-4" aria-hidden />
              Je participe
            </a>
            <Link
              href="/echanges?canal=noel"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-7 py-4 font-bold text-white hover:bg-white/10"
            >
              <MessagesSquare className="h-4 w-4" aria-hidden />
              Préparer avec l’équipe
            </Link>
          </div>
        </div>
      </header>

      {/* ── Programme ─────────────────────────────────────────────────── */}
      <section aria-labelledby="titre-programme" className="border-t border-white/10 bg-nuit-claire/40">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 id="titre-programme" className="text-center font-display text-4xl font-semibold">
            Le programme de la journée
          </h2>
          <ol className="relative mx-auto mt-12 max-w-2xl border-l border-or/40 pl-8">
            {NOEL.programme.map((etape) => (
              <li key={etape.heure} className="relative mb-10 last:mb-0">
                <span className="absolute -left-[2.6rem] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-nuit ring-2 ring-or">
                  <span className="h-2 w-2 rounded-full bg-or" />
                </span>
                <p className="font-display text-2xl font-semibold text-or">{etape.heure}</p>
                <h3 className="mt-1 text-xl font-semibold">{etape.titre}</h3>
                <p className="mt-1 leading-relaxed text-nuit-pale">{etape.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Dons ──────────────────────────────────────────────────────── */}
      <section id="dons" aria-labelledby="titre-dons" className="scroll-mt-20 border-t border-white/10">
        <div className="mx-auto grid grid-cols-1 max-w-5xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <Gift className="h-10 w-10 text-or" aria-hidden />
            <h2 id="titre-dons" className="mt-4 font-display text-4xl font-semibold">Ce qui nous aide</h2>
            <p className="mt-3 leading-relaxed text-nuit-pale">
              Les dons sont collectés en décembre auprès des paroisses et des commerçants partenaires du quartier, puis
              remis le jour J. Merci de privilégier le neuf pour les sous-vêtements et les chaussettes.
            </p>
            <Link href="/commerces" className="mt-5 inline-flex items-center gap-2 font-bold text-or hover:underline">
              <Store className="h-4 w-4" aria-hidden />
              Les commerces partenaires
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {NOEL.dons.map((d) => (
              <li key={d} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <Star className="h-4 w-4 flex-shrink-0 fill-or text-or" aria-hidden />
                {d}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Inscription ───────────────────────────────────────────────── */}
      <section id="participer" aria-labelledby="titre-participer" className="scroll-mt-20 border-t border-white/10 bg-creme text-encre">
        <div className="mx-auto grid grid-cols-1 max-w-5xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-coeur">Participer</p>
            <h2 id="titre-participer" className="mt-1 font-display text-4xl font-semibold leading-tight">
              Venez fêter Noël avec nous
            </h2>
            <p className="mt-3 leading-relaxed text-encre-douce">
              Bénévoles d’un jour ou de toujours, commerçants, paroisses, chorales, voisins : il y a une place pour chacun.
              Inscrivez-vous, nous vous recontactons.
            </p>
            <blockquote className="mt-8 border-l-2 border-or pl-4">
              <p className="font-display text-lg italic leading-relaxed text-encre">
                « J’avais faim, et vous m’avez donné à manger ; j’étais un étranger, et vous m’avez accueilli. »
              </p>
              <footer className="mt-1 text-sm text-encre-pale">Évangile selon saint Matthieu, 25, 35</footer>
            </blockquote>
          </div>
          <div className="flex flex-col gap-4">
            <AvisDemo persistant={store.infos().persistant} />
            <InscriptionNoel compteurs={compteurs} />
          </div>
        </div>
      </section>
    </div>
  );
}
