import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, ExternalLink, Map as IconeCarte, Megaphone, Phone, Search } from "lucide-react";
import RechercheGuidee from "@/components/aide/RechercheGuidee";
import { BOUTON_COEUR } from "@/lib/styles";
import { instantParis } from "@/lib/time";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Trouver une aide",
  description:
    "Manger, dormir à l’abri, se laver, se soigner, parler : deux questions pour trouver ce qui est ouvert au cœur de Paris, pour soi ou pour quelqu’un.",
};

const NUMEROS = [
  { n: "115", t: "Mise à l’abri" },
  { n: "15", t: "Urgence médicale" },
  { n: "112", t: "Tout téléphone" },
];

export default function PageAide() {
  const instant = instantParis();

  return (
    <>
      <header className="border-b border-sable bg-gradient-to-b from-or-pale to-creme">
        <div className="mx-auto max-w-4xl px-4 pb-3 pt-3 sm:px-6 sm:pb-4 sm:pt-8 lg:pb-4 lg:pt-5">
          <div className="items-center justify-between gap-3 lg:flex">
            <h1 className="max-lg:sr-only inline-flex items-center gap-2.5 font-display text-[1.6rem] font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2rem]">
              <Search className="h-6 w-6 flex-shrink-0 text-or-fonce sm:h-7 sm:w-7" aria-hidden />
              Trouver une aide
            </h1>
            <Link
              href="/carte?vue=carte"
              className="hidden flex-shrink-0 items-center gap-2 rounded-full bg-encre lg:inline-flex px-4 py-2.5 text-sm font-bold text-white shadow-douce transition-colors hover:bg-encre-douce sm:px-5 sm:py-3 sm:text-[15px] lg:py-2.5"
            >
              <IconeCarte className="h-4 w-4" aria-hidden />
              <span className="sm:hidden">La carte</span>
              <span className="hidden sm:inline">Voir la carte des aides</span>
            </Link>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-coeur px-2.5 py-2 text-white shadow-chaude sm:gap-4 sm:rounded-3xl sm:px-5 sm:py-3 lg:mt-3 lg:py-2">
            <p className="w-[3.6rem] flex-shrink-0 text-[12.5px] font-bold leading-tight sm:w-auto sm:text-sm">
              <span className="sm:hidden">
                Urgence
                <br />
                <span className="font-semibold text-white/85">gratuit</span>
              </span>
              <span className="hidden sm:inline">
                Urgence ? <span className="font-semibold text-white/85">Appelez, c’est gratuit :</span>
              </span>
            </p>
            <div className="grid flex-1 grid-cols-3 gap-1.5 sm:gap-2">
              {NUMEROS.map((u) => (
                <a
                  key={u.n}
                  href={`tel:${u.n}`}
                  className="flex flex-col items-center rounded-xl bg-white/15 px-1 py-1.5 text-center hover:bg-white/25 sm:flex-row sm:justify-center sm:gap-2 sm:px-2 sm:py-2 lg:py-1.5"
                >
                  <span className="flex items-center gap-1.5 text-lg font-bold leading-none sm:text-xl">
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                    {u.n}
                  </span>
                  <span className="mt-0.5 whitespace-nowrap text-[10.5px] text-white/85 sm:mt-0 sm:text-sm">{u.t}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 pb-10 pt-3 sm:px-6 sm:pt-8 lg:pt-5">
        <RechercheGuidee jourDuJour={instant.jour} />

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
            <Compass className="h-8 w-8 text-or-fonce" aria-hidden />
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
