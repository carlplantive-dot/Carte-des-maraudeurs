import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import Neige from "@/components/noel/Neige";
import { NOEL, compteARebours, dateNoelEnLettres, joursAvantNoel, prochainNoel, titreNoelInsecable } from "@/data/noel";
import { InstantParis } from "@/lib/time";

/** Le rendez-vous de l'hiver, en bannière nocturne. */
export default function BanniereNoel({ instant }: { instant: InstantParis }) {
  const jours = joursAvantNoel(instant.annee, instant.mois, instant.quantieme);
  const { date } = prochainNoel(instant.annee, instant.mois, instant.quantieme);
  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-nuit text-white shadow-2xl">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(70%_90%_at_85%_20%,rgb(238_186_74/0.28),transparent_60%),radial-gradient(60%_80%_at_0%_100%,rgb(201_36_44/0.25),transparent_60%)]"
      />
      <Neige nombre={22} />
      <div className="relative grid grid-cols-1 items-center gap-6 p-6 sm:p-10 md:grid-cols-[auto_1fr_auto]">
        <div className="mx-auto w-32 rounded-full bg-white p-2 shadow-[0_0_60px_rgb(238_186_74/0.45)] sm:w-40 md:mx-0">
          <Image
            src="/brand/noel-des-sans-abris.webp"
            alt="Logo du Noël des sans-abris"
            width={400}
            height={400}
            sizes="160px"
            className="h-auto w-full rounded-full"
          />
        </div>
        <div className="text-center md:text-left">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-or">
            <Star className="h-3.5 w-3.5 fill-or" aria-hidden />
            Chaque hiver · {compteARebours(jours)}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
            {titreNoelInsecable()[0]} <span className="whitespace-nowrap">{titreNoelInsecable()[1]}</span>
          </h2>
          <p className="mt-2 text-lg text-nuit-pale">
            <span className="font-semibold text-white">{dateNoelEnLettres(date)}</span>, {NOEL.horaires}. Un repas de fête,
            un vestiaire chaud, des soins, des cadeaux et des chants : une journée pour que chacun soit fêté.
          </p>
        </div>
        <Link
          href="/noel"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-or px-6 py-3.5 font-bold text-nuit transition-colors hover:bg-or-vif"
        >
          Je participe
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
