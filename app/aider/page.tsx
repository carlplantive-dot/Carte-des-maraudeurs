import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Church, Flame, Gift, MapPin, Megaphone, MessagesSquare, Store, Users } from "lucide-react";
import PortesAider from "@/components/aider/PortesAider";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import { evenementsAVenir } from "@/data/evenements";
import { NOEL } from "@/data/noel";
import { capitale } from "@/lib/format";
import { getActionsCoeur } from "@/lib/initiatives";
import { instantParis, plageHoraire, resumeJours } from "@/lib/time";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Je veux aider",
  description:
    "Participer à des maraudes ou à un événement, devenir donateur, inscrire son commerce ou son association : toutes les façons d’aider au cœur de Paris.",
};

const TITRE_SECTION = "font-display text-[21px] font-bold tracking-[-0.01em] text-encre sm:text-2xl";
const LISTE = "overflow-hidden rounded-[20px] border border-sable bg-papier";

/** Une ligne de liste qui mène ailleurs : icône, titre, précision. */
function LigneLien({ href, icone: IconeLigne, titre, texte }: { href: string; icone: typeof Store; titre: string; texte: string }) {
  return (
    <li className="border-b border-sable last:border-b-0">
      <Link href={href} className="group flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-creme">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-coeur-pale text-coeur">
          <IconeLigne className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-bold text-encre group-hover:text-coeur">{titre}</span>
          <span className="text-sm leading-snug text-encre-douce">{texte}</span>
        </span>
        <ChevronRight className="h-5 w-5 flex-shrink-0 text-encre-pale" aria-hidden />
      </Link>
    </li>
  );
}

export default async function PageAider() {
  const { actions } = await getActionsCoeur();
  const recrutent = actions.filter((a) => a.benevole_url).slice(0, 8);
  const [prochain] = evenementsAVenir(instantParis());

  return (
    <div className="mx-auto w-full max-w-3xl pb-10 sm:px-6 sm:pb-14">
      <section className="px-4 pt-6 sm:px-0 sm:pt-10">
        <h1 className="max-lg:sr-only font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre sm:text-[40px]">Je veux aider</h1>
        <p className="mt-1.5 hidden text-[17px] text-encre-douce lg:block">Le quartier a besoin de vous.</p>
      </section>

      <PortesAider />

      <section id="maraudes" aria-labelledby="titre-maraudes" className="scroll-mt-24 px-4 pt-6 sm:px-0 sm:pt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="titre-maraudes" className={TITRE_SECTION}>
            Elles recrutent
          </h2>
          <Link href="/contacts" className="text-[15px] font-bold text-coeur hover:underline">
            Tous les organismes
          </Link>
        </div>
        <ul className={LISTE}>
          {recrutent.map((a) => (
            <li key={a.id} className="flex items-center gap-3 border-b border-sable px-3.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <Link href={`/action/${a.id}`} className="text-base font-bold leading-snug text-encre hover:text-coeur">
                  {a.nom}
                </Link>
                <span className="text-sm text-encre-douce">
                  {a.association} · {capitale(resumeJours(a.jours))} · {plageHoraire(a)}
                </span>
              </span>
              <BoutonEngager
                action={{ id: a.id, nom: a.nom, association: a.association, benevole_url: a.benevole_url }}
                icone={false}
                className="inline-flex h-10 flex-shrink-0 items-center rounded-full bg-coeur-pale px-3.5 text-sm font-bold text-coeur transition-colors hover:bg-coeur-bord"
              />
            </li>
          ))}
          <li className="flex items-center gap-3 px-3.5 py-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-base font-bold leading-snug text-encre">Une autre équipe</span>
              <span className="text-sm text-encre-douce">L’équipe Cœur de Paris vous oriente</span>
            </span>
            <BoutonEngager
              icone={false}
              className="inline-flex h-10 flex-shrink-0 items-center rounded-full bg-coeur-pale px-3.5 text-sm font-bold text-coeur transition-colors hover:bg-coeur-bord"
            />
          </li>
        </ul>
        <Link
          href="/espace-maraudes"
          className="mt-2.5 flex items-center justify-between rounded-2xl bg-nuit px-3.5 py-3 text-[15px] font-bold text-white transition-colors hover:bg-nuit-claire"
        >
          Déjà en maraude ? Votre espace
          <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
        </Link>
      </section>

      <section id="donner" aria-labelledby="titre-donner" className="scroll-mt-24 px-4 pt-7 sm:px-0 sm:pt-10">
        <h2 id="titre-donner" className={`${TITRE_SECTION} mb-3`}>
          Ce qui manque
        </h2>
        <ul className="flex flex-wrap gap-2">
          {NOEL.dons.map((d) => (
            <li key={d} className="rounded-full bg-or-clair px-3.5 py-2 text-[15px] font-semibold leading-tight text-[#5C3E06]">
              {d}
            </li>
          ))}
        </ul>
        <Link
          href="/commerces"
          className="mt-3.5 flex h-12 items-center justify-center gap-2 rounded-full border border-sable-fonce bg-papier text-[15px] font-bold text-encre transition-colors hover:border-or hover:bg-or-pale"
        >
          <MapPin className="h-[18px] w-[18px]" aria-hidden />
          Où déposer près de moi
        </Link>
        <ul className={`${LISTE} mt-3`}>
          <LigneLien href="/echanges/donateurs" icone={MessagesSquare} titre="Le canal des donateurs" texte="Ce qui manque aux associations, au jour le jour" />
          <LigneLien href="/noel#dons" icone={Gift} titre="Les dons pour le Noël" texte="Ce qui fera plaisir le 24 décembre" />
        </ul>
      </section>

      <section id="evenement" aria-labelledby="titre-evenement" className="scroll-mt-24 px-4 pt-7 sm:px-0 sm:pt-10">
        <h2 id="titre-evenement" className={`${TITRE_SECTION} mb-3`}>
          Le prochain rendez-vous
        </h2>
        {prochain && (
          <Link
            href={prochain.href}
            className="group flex flex-col gap-3 rounded-3xl bg-nuit p-[18px] text-white shadow-[0_16px_32px_-18px_rgb(21_32_59/0.7)] transition-colors hover:bg-nuit-claire sm:flex-row sm:items-center sm:gap-5 sm:p-6"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[21px] font-bold leading-[1.15] sm:text-2xl">{prochain.titre}</span>
              <span className="mt-1 block text-[15px] text-nuit-texte">
                {capitale(prochain.dateEnLettres)}
                {prochain.horaires && `, ${prochain.horaires}`}
              </span>
            </span>
            <span className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-or px-7 text-base font-bold text-nuit transition-colors group-hover:bg-or-vif">
              Je participe
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
            </span>
          </Link>
        )}
        <Link href="/evenements" className="mt-2.5 block py-1 text-center text-[15px] font-bold text-coeur hover:underline">
          Tous les événements
        </Link>
      </section>

      <section id="organisme" aria-labelledby="titre-organisme" className="scroll-mt-24 px-4 pt-7 sm:px-0 sm:pt-10">
        <h2 id="titre-organisme" className={`${TITRE_SECTION} mb-3`}>
          Inscrire mon organisme
        </h2>
        <ul className={LISTE}>
          <LigneLien href="/commerces#inscription" icone={Store} titre="Un commerce" texte="Invendus, café suspendu, une prise pour recharger" />
          <LigneLien href="/echanges/acteurs" icone={Users} titre="Une association ou une maraude" texte="Présentez-vous : l’équipe l’ajoute à la carte" />
          <LigneLien href="/echanges/paroisses" icone={Church} titre="Une paroisse" texte="Vos accueils et vos repas, sur la carte" />
        </ul>
      </section>

      <section aria-labelledby="titre-aussi" className="px-4 pt-7 sm:px-0 sm:pt-10">
        <h2 id="titre-aussi" className={`${TITRE_SECTION} mb-3`}>
          Et aussi
        </h2>
        <ul className={LISTE}>
          <LigneLien href="/signaler" icone={Megaphone} titre="Signaler un besoin" texte="Une maraude prend le relais" />
          <LigneLien href="/echanges" icone={MessagesSquare} titre="Rejoindre les acteurs" texte="Un canal par famille d’acteurs" />
          <LigneLien href="/prieres" icone={Flame} titre="Prier" texte="Déposer une intention, prier pour celles des autres" />
        </ul>
      </section>
    </div>
  );
}
