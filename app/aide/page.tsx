import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, LifeBuoy, Megaphone, Phone } from "lucide-react";
import RechercheGuidee from "@/components/aide/RechercheGuidee";
import { BOUTON_COEUR } from "@/lib/styles";
import { instantParis } from "@/lib/time";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Chercher une aide",
  description:
    "Manger, dormir à l’abri, se laver, se soigner, parler : deux questions pour trouver ce qui est ouvert au cœur de Paris, pour soi ou pour quelqu’un.",
};

const NUMEROS = [
  { n: "115", t: "Être mis à l’abri" },
  { n: "15", t: "Urgence médicale" },
  { n: "112", t: "Depuis tout téléphone" },
];

export default function PageAide() {
  const instant = instantParis();

  return (
    <>
      <header className="border-b border-sable bg-gradient-to-b from-or-pale to-creme">
        <div className="mx-auto max-w-4xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
          <p className="inline-flex items-center gap-2 rounded-full border border-or/40 bg-papier/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-coeur">
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
            Chercher une aide
          </p>
          <h1 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Vous n’êtes pas seul.
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-encre-douce">
            Pour vous ou pour quelqu’un que vous avez croisé : répondez à deux questions, et voyez où aller au cœur de
            Paris. C’est gratuit et sans condition.
          </p>
          <div className="mt-6 rounded-3xl bg-coeur p-4 text-white shadow-chaude sm:p-5">
            <p className="text-sm font-bold">En danger, malade, ou dehors par grand froid ? Appelez, c’est gratuit :</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {NUMEROS.map((u) => (
                <a key={u.n} href={`tel:${u.n}`} className="flex flex-col items-center rounded-2xl bg-white/15 px-2 py-2.5 text-center hover:bg-white/25 sm:flex-row sm:gap-3 sm:px-4 sm:text-left">
                  <span className="flex items-center gap-1.5 text-2xl font-bold leading-none">
                    <Phone className="h-4 w-4" aria-hidden />
                    {u.n}
                  </span>
                  <span className="mt-1 text-xs text-white/85 sm:mt-0 sm:text-sm">{u.t}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10 sm:px-6">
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
