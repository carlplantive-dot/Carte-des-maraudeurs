import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Church, HandHeart, LifeBuoy, Map, Megaphone } from "lucide-react";
import { LogoComplet } from "@/components/brand/Logo";
import { Bougie } from "@/components/Icone";
import BanniereNoel from "@/components/noel/BanniereNoel";
import LieuxCles from "@/components/accueil/LieuxCles";
import CarteAction, { StatutAction } from "@/components/ui/CarteAction";
import { SECTIONS } from "@/components/layout/sections";
import { paroisses } from "@/data/paroisses";
import { getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { BOUTON_CONTOUR, BOUTON_COEUR, BOUTON_OR } from "@/lib/styles";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours, JOURS } from "@/lib/time";
import { QUARTIERS } from "@/lib/zone";
import { Maraude } from "@/types/maraude";

export const revalidate = 300;

function programmeDuJour(actions: Maraude[]) {
  const instant = instantParis();
  const statut = (a: Maraude): StatutAction =>
    isEnCours(a, instant) ? "en-cours" : commenceBientot(a, instant) ? "bientot" : null;

  const duJour = actions.filter((a) => aLieuLe(a, instant.jour, instant.mois)).sort(compareHoraire);
  const aVenir = duJour.filter((a) => {
    if (isEnCours(a, instant)) return true;
    if (!a.horaire_debut) return false;
    const [h, m] = a.horaire_debut.split(":").map(Number);
    return h * 60 + m > instant.minutes;
  });

  if (aVenir.length > 0) {
    // Ce qui se passe maintenant d'abord, puis par heure de début.
    const tries = [...aVenir].sort((a, b) => Number(isEnCours(b, instant)) - Number(isEnCours(a, instant)) || compareHoraire(a, b));
    return { titre: "Aujourd’hui", jour: instant.jour, actions: tries.slice(0, 6).map((a) => ({ a, s: statut(a) })), total: duJour.length, instant };
  }

  // Tard le soir : on montre déjà le programme du lendemain.
  const demain = JOURS[(JOURS.indexOf(instant.jour) + 1) % 7];
  const deDemain = actions.filter((a) => aLieuLe(a, demain, instant.mois)).sort(compareHoraire);
  return { titre: "Demain", jour: demain, actions: deDemain.slice(0, 6).map((a) => ({ a, s: null as StatutAction })), total: deDemain.length, instant };
}

export default async function Accueil() {
  const { actions } = await getActionsCoeur();
  const programme = programmeDuJour(actions);
  const { instant } = programme;
  const associations = new Set(actions.map((a) => a.association)).size;
  const avecActions = paroissesAvecActions(actions).filter((p) => p.actionsLiees.length > 0).length;
  const saisonDeNoel = instant.mois === 11 || (instant.mois === 12 && instant.quantieme <= 24);

  return (
    <>
      {/* ── Accueil ───────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_8%,var(--color-or-clair),transparent_72%),radial-gradient(40%_35%_at_85%_80%,var(--color-coeur-pale),transparent_70%)]"
        />
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-14 pt-8 text-center sm:px-6 sm:pt-12">
          <LogoComplet className="animate-apparition h-52 w-auto sm:h-56" battement idArc="arc-accueil" />
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-or-fonce sm:text-[13px]">
            {[...QUARTIERS.slice(0, 5), "les îles"].map((q, i) => (
              <Fragment key={q}>
                {i > 0 && " · "}
                <span className="whitespace-nowrap">{q}</span>
              </Fragment>
            ))}
          </p>
          <h1 className="mt-5 font-display text-[clamp(1.85rem,8.6vw,2.6rem)] font-semibold leading-[1.08] tracking-tight text-encre sm:text-5xl lg:text-[3.25rem]">
            <span className="block text-or-fonce">Au cœur de Paris,</span>
            <span className="block">des portes ouvertes,</span>
            <span className="block">des mains tendues,</span>
            <em className="block font-medium text-coeur">des cœurs qui veillent.</em>
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-encre-douce sm:text-xl">
            Associations, maraudeurs, commerçants, paroisses et voisins : tous ceux qui prennent soin des personnes de
            la rue, du Châtelet à l’Hôtel de Ville, réunis en un seul lieu.
          </p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link href="/aide" className={`${BOUTON_OR} px-7 py-4 text-base`}>
              <LifeBuoy className="h-5 w-5" aria-hidden />
              J’ai besoin d’aide
            </Link>
            <Link href="/aider" className={`${BOUTON_COEUR} px-7 py-4 text-base`}>
              <HandHeart className="h-5 w-5" aria-hidden />
              Je veux aider
            </Link>
          </div>
          <Link href="/carte" className="group mt-5 inline-flex items-center gap-2 font-semibold text-encre hover:text-coeur">
            <Map className="h-4 w-4" aria-hidden />
            Explorer la carte des initiatives
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <p className="mt-8 text-sm text-encre-douce">
            Une personne en danger ? Appelez le{" "}
            <a href="tel:115" className="font-bold text-coeur underline-offset-2 hover:underline">115</a>, le{" "}
            <a href="tel:15" className="font-bold text-coeur underline-offset-2 hover:underline">15</a> ou le{" "}
            <a href="tel:112" className="font-bold text-coeur underline-offset-2 hover:underline">112</a>.
          </p>
        </div>
      </section>

      {saisonDeNoel && (
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <BanniereNoel instant={instant} />
        </div>
      )}

      {/* ── Les lieux d'accueil clés : d'abord, pour bien orienter ───────── */}
      <div className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6">
        <LieuxCles actions={actions} instant={instant} />
      </div>

      {/* ── Le programme du jour ──────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-coeur">
              {programme.titre}, {programme.jour.toLowerCase()}
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Qui passe au cœur de Paris ?</h2>
            <p className="mt-2 max-w-xl text-encre-douce">
              {programme.total > 0
                ? `${programme.total} maraudes, repas et accueils ${programme.titre === "Demain" ? "demain" : "aujourd’hui"} dans le quartier.`
                : "Le programme se remplit au fil des contributions des associations."}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/horaires" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <CalendarClock className="h-4 w-4" aria-hidden />
              Toute la semaine
            </Link>
            <Link href="/carte" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <Map className="h-4 w-4" aria-hidden />
              La carte
            </Link>
          </div>
        </div>
        {programme.actions.length > 0 ? (
          <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
            {programme.actions.map(({ a, s }) => (
              <li key={a.id}>
                <CarteAction action={a} statut={s} avecJours={false} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-sable-fonce p-6 text-center text-encre-douce">
            Aucune action n’est encore inscrite pour ce jour. Consultez{" "}
            <Link href="/horaires" className="font-semibold text-coeur hover:underline">
              le programme de la semaine
            </Link>
            .
          </p>
        )}
      </section>

      {/* ── Tout ce que l'on peut faire ici ───────────────────────────── */}
      <section className="border-y border-sable bg-creme-fonce/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Un seul lieu pour veiller ensemble sur le quartier
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-encre-douce">
            Trouver une aide, rejoindre une maraude, prévenir quand quelqu’un a besoin de nous, se parler entre acteurs,
            prier les uns pour les autres.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map((s) => {
              const IconeSection = s.icone;
              const enAvant = s.href === "/signaler";
              return (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    className={`group flex h-full flex-col rounded-3xl border p-6 transition hover:-translate-y-0.5 ${
                      enAvant
                        ? "border-coeur bg-coeur text-white shadow-chaude hover:bg-coeur-fonce"
                        : "border-sable bg-papier shadow-douce hover:border-or/70"
                    }`}
                  >
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                        enAvant ? "bg-white/15 text-white" : "bg-coeur-pale text-coeur"
                      }`}
                    >
                      <IconeSection className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="mt-5 font-display text-xl font-semibold">{s.long}</span>
                    <span className={`mt-1.5 flex-1 leading-relaxed ${enAvant ? "text-white/85" : "text-encre-douce"}`}>
                      {s.description}
                    </span>
                    <span
                      className={`mt-4 inline-flex items-center gap-1.5 text-sm font-bold ${enAvant ? "text-white" : "text-coeur"}`}
                    >
                      {enAvant ? "Signaler maintenant" : "Découvrir"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── En chiffres ───────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { n: actions.length, t: "actions solidaires recensées" },
            { n: associations, t: "associations et structures" },
            { n: paroisses.length, t: `paroisses, dont ${avecActions} avec un accueil` },
            { n: "7/7", t: "des maraudes chaque jour de la semaine" },
          ].map((c) => (
            <div key={c.t} className="rounded-3xl border border-sable bg-papier p-6 shadow-douce">
              <dt className="sr-only">{c.t}</dt>
              <dd>
                <span className="block font-display text-4xl font-semibold text-coeur sm:text-5xl">{c.n}</span>
                <span className="mt-1 block text-sm leading-snug text-encre-douce">{c.t}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Paroisses & prière ────────────────────────────────────────── */}
      <section className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-5 px-4 pb-14 sm:px-6 lg:grid-cols-2">
        <Link
          href="/paroisses"
          className="group relative overflow-hidden rounded-[2rem] border border-sable bg-papier p-8 shadow-douce transition hover:border-or/70"
        >
          <Church className="h-10 w-10 text-[#4E4592]" aria-hidden />
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight">Les paroisses du cœur de Paris</h2>
          <p className="mt-3 max-w-md leading-relaxed text-encre-douce">
            De Saint-Eustache à Notre-Dame, de Saint-Merry à Saint-Gervais : leurs accueils, leurs repas, leurs maraudes,
            et un canal de dialogue ouvert aux associations et aux habitants.
          </p>
          <span className="mt-6 inline-flex items-center gap-1.5 font-bold text-coeur">
            Dialoguer avec les paroisses
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
        <Link
          href="/prieres"
          className="group relative overflow-hidden rounded-[2rem] bg-encre p-8 text-white shadow-douce transition hover:bg-[#2f2725]"
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(45%_70%_at_88%_40%,rgb(238_186_74/0.35),transparent_70%)]"
          />
          <Bougie className="absolute bottom-0 right-8 h-40 w-auto opacity-95 sm:right-12 sm:h-48" />
          <div className="relative max-w-sm">
            <h2 className="font-display text-3xl font-semibold tracking-tight">Déposer une intention de prière</h2>
            <p className="mt-3 leading-relaxed text-white/75">
              Croyant ou non, confiez une pensée, un prénom, une intention. Une bougie s’allume, et d’autres prient avec
              vous.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 font-bold text-or">
              Allumer une bougie
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </div>
        </Link>
      </section>

      {!saisonDeNoel && (
        <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <BanniereNoel instant={instant} />
        </div>
      )}

      {/* ── Envoi ─────────────────────────────────────────────────────── */}
      <section className="border-t border-sable bg-gradient-to-b from-creme to-or-pale">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6">
          <p className="font-display text-3xl font-medium italic leading-snug text-encre sm:text-4xl">
            Ici, personne n’est de passage :<br />chacun est attendu.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/signaler" className={BOUTON_COEUR}>
              <Megaphone className="h-4 w-4" aria-hidden />
              Signaler un besoin
            </Link>
            <Link href="/echanges" className={BOUTON_CONTOUR}>
              Rejoindre les acteurs du quartier
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
