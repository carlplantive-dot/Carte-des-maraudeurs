import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarHeart, Clock, MapPin, MessagesSquare } from "lucide-react";
import BanniereNoel from "@/components/noel/BanniereNoel";
import EnTete from "@/components/ui/EnTete";
import { evenementsAVenir } from "@/data/evenements";
import { BOUTON_CONTOUR } from "@/lib/styles";
import { instantParis } from "@/lib/time";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Les événements à venir",
  description: "Le Noël des sans-abris et les autres rendez-vous solidaires du cœur de Paris : dates, lieux, comment participer.",
};

export default function PageEvenements() {
  const instant = instantParis();
  const evenements = evenementsAVenir(instant);

  return (
    <>
      <EnTete icone={CalendarHeart} surtitre="Événements" titre="Les rendez-vous du quartier">
        <p>
          Les grands moments où associations, paroisses, commerçants, voisins et personnes de la rue se retrouvent. Chacun
          peut y venir, aider, donner ou chanter.
        </p>
      </EnTete>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6">
        {evenements.map((e) =>
          e.noel ? (
            <BanniereNoel key={e.id} instant={instant} />
          ) : (
            <article key={e.id} className="flex flex-col gap-3 rounded-3xl border border-sable bg-papier p-6 shadow-douce sm:flex-row sm:items-center sm:gap-6">
              <div className="flex h-20 w-20 flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-coeur-pale text-coeur">
                <span className="font-display text-3xl font-semibold leading-none">{e.date.slice(8)}</span>
                <span className="text-xs font-bold uppercase tracking-wide">{new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(new Date(`${e.date}T12:00:00Z`))}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-2xl font-semibold">{e.titre}</h2>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-encre-douce">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden />
                    <span className="first-letter:uppercase">{e.dateEnLettres}</span>
                    {e.horaires && `, ${e.horaires}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {e.lieu}
                  </span>
                </p>
                <p className="mt-2 leading-relaxed text-encre-douce">{e.resume}</p>
              </div>
              <Link href={e.href} className={`${BOUTON_CONTOUR} flex-shrink-0`}>
                Participer
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </article>
          )
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            href="/echanges?canal=noel"
            className="group flex items-start gap-4 rounded-3xl border border-sable bg-papier p-6 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
          >
            <MessagesSquare className="mt-1 h-6 w-6 flex-shrink-0 text-coeur" aria-hidden />
            <span>
              <span className="block font-display text-xl font-semibold">Préparer ensemble</span>
              <span className="mt-1 block leading-relaxed text-encre-douce">
                Équipes, dons, logistique, chorales : l’organisation se fait dans le canal « Préparer le Noël ».
              </span>
            </span>
          </Link>
          <Link
            href="/echanges?canal=acteurs"
            className="group flex items-start gap-4 rounded-3xl border border-sable bg-papier p-6 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
          >
            <CalendarHeart className="mt-1 h-6 w-6 flex-shrink-0 text-or-fonce" aria-hidden />
            <span>
              <span className="block font-display text-xl font-semibold">Un événement à annoncer ?</span>
              <span className="mt-1 block leading-relaxed text-encre-douce">
                Une collecte, un repas, une veillée : présentez-le dans le canal « Tout le quartier », l’équipe l’ajoute ici.
              </span>
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
