import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, Building2, CalendarClock, CalendarHeart, Church, Clock, Footprints, HandCoins, LifeBuoy, Map, MapPin, Megaphone, MessagesSquare, Phone } from "lucide-react";
import { LogoComplet } from "@/components/brand/Logo";
import { Bougie } from "@/components/Icone";
import BanniereNoel from "@/components/noel/BanniereNoel";
import { genreAction } from "@/components/carte/lieux";
import CarteAction, { StatutAction } from "@/components/ui/CarteAction";
import { evenementsAVenir } from "@/data/evenements";
import { getActionsCoeur } from "@/lib/initiatives";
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

const NUMEROS = [
  { n: "115", t: "Mise à l’abri" },
  { n: "15", t: "Urgence médicale" },
  { n: "112", t: "Tout téléphone" },
];

const FACONS_D_AIDER = [
  {
    href: "/aider#maraudes",
    icone: Footprints,
    titre: "Participer à des maraudes",
    texte: "Rejoindre une équipe qui va à la rencontre des personnes de la rue, le soir ou le matin.",
  },
  {
    href: "/evenements",
    icone: CalendarHeart,
    titre: "Participer à un événement",
    texte: "Le Noël des sans-abris et les autres rendez-vous du quartier ont besoin de bras.",
  },
  {
    href: "/aider#donner",
    icone: HandCoins,
    titre: "Devenir donateur",
    texte: "Vêtements chauds, hygiène, nourriture : ce qui manque, et où le déposer.",
  },
  {
    href: "/aider#organisme",
    icone: Building2,
    titre: "M’inscrire en tant qu’organisme",
    texte: "Commerce, association, paroisse : rejoindre le réseau et apparaître sur la carte.",
  },
];

export default async function Accueil() {
  const { actions } = await getActionsCoeur();
  // Sur l'accueil, les maraudes seulement : les lieux d'accueil se trouvent par « Chercher une aide ».
  const programme = programmeDuJour(actions.filter((a) => genreAction(a) === "maraude"));
  const { instant } = programme;
  const [prochain] = evenementsAVenir(instant);

  return (
    <>
      {/* ── La formule, une porte, les numéros clés ───────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_8%,var(--color-or-clair),transparent_72%),radial-gradient(40%_35%_at_85%_80%,var(--color-coeur-pale),transparent_70%)]"
        />
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-12 pt-8 text-center sm:px-6 sm:pt-12">
          <LogoComplet className="animate-apparition h-48 w-auto sm:h-52" battement idArc="arc-accueil" />
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-or-fonce sm:text-[13px]">
            {[...QUARTIERS.slice(0, 5), "les îles"].map((q, i) => (
              <Fragment key={q}>
                {i > 0 && " · "}
                <span className="whitespace-nowrap">{q}</span>
              </Fragment>
            ))}
          </p>
          <h1 className="mt-5 font-display text-[clamp(1.85rem,8.6vw,2.6rem)] font-semibold leading-[1.08] tracking-tight text-encre sm:text-5xl lg:text-[3.25rem]">
            <span className="block">Des portes ouvertes,</span>
            <span className="block">des mains tendues,</span>
            <em className="block font-medium text-coeur">des cœurs qui veillent.</em>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-encre-douce">
            Associations, maraudeurs, commerçants, paroisses et voisins : tous ceux qui prennent soin des personnes de
            la rue, du Châtelet à l’Hôtel de Ville, réunis en un seul lieu.
          </p>
          <Link href="/aide" className={`${BOUTON_OR} mt-8 w-full max-w-xs px-8 py-4 text-lg sm:w-auto`}>
            <LifeBuoy className="h-5 w-5" aria-hidden />
            Chercher une aide
          </Link>
          <p className="mt-2 text-sm text-encre-douce">Pour soi ou pour quelqu’un : deux questions, et la liste des lieux.</p>
          <div className="mt-7 w-full max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-coeur">Numéros clés · gratuits, 24h/24</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {NUMEROS.map((u) => (
                <a
                  key={u.n}
                  href={`tel:${u.n}`}
                  className="flex flex-col items-center rounded-2xl border border-coeur/25 bg-papier/80 px-2 py-2.5 shadow-douce transition hover:border-coeur"
                >
                  <span className="flex items-center gap-1.5 text-2xl font-bold leading-none text-coeur">
                    <Phone className="h-4 w-4" aria-hidden />
                    {u.n}
                  </span>
                  <span className="mt-1 text-xs text-encre-douce">{u.t}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── L'événement à venir ──────────────────────────────────────── */}
      {prochain && (
        <section aria-labelledby="titre-evenement" className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 id="titre-evenement" className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-or-fonce">
              <CalendarHeart className="h-4 w-4" aria-hidden />
              L’événement à venir
            </h2>
            <Link href="/evenements" className="inline-flex items-center gap-1 text-sm font-semibold text-encre-douce hover:text-coeur">
              Tous les événements
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          {prochain.noel ? (
            <BanniereNoel instant={instant} />
          ) : (
            <Link
              href={prochain.href}
              className="group flex flex-col gap-2 rounded-[2rem] border border-sable bg-papier p-6 shadow-douce transition hover:border-or/70 sm:p-8"
            >
              <span className="font-display text-3xl font-semibold">{prochain.titre}</span>
              <span className="flex flex-wrap gap-x-4 gap-y-1 text-encre-douce">
                <span className="inline-flex items-center gap-1.5 first-letter:uppercase">
                  <Clock className="h-4 w-4" aria-hidden />
                  {prochain.dateEnLettres}
                  {prochain.horaires && `, ${prochain.horaires}`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {prochain.lieu}
                </span>
              </span>
              <span className="max-w-2xl leading-relaxed text-encre-douce">{prochain.resume}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 font-bold text-coeur">
                Participer
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          )}
        </section>
      )}

      {/* ── Les maraudes du jour ─────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-coeur">
              {programme.titre}, {programme.jour.toLowerCase()}
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Les maraudes du jour</h2>
            <p className="mt-2 max-w-xl text-encre-douce">
              {programme.total > 0
                ? `${programme.total} maraude${programme.total > 1 ? "s" : ""} ${programme.titre === "Demain" ? "demain" : "aujourd’hui"} dans le quartier : les équipes qui vont à la rencontre des personnes de la rue.`
                : "Le programme se remplit au fil des contributions des associations."}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/horaires" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <CalendarClock className="h-4 w-4" aria-hidden />
              Toute la semaine
            </Link>
            <Link href={`/carte?couche=maraude&jour=${programme.jour}`} className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <Map className="h-4 w-4" aria-hidden />
              Sur la carte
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
            Aucune maraude n’est encore inscrite pour ce jour. Consultez{" "}
            <Link href="/horaires" className="font-semibold text-coeur hover:underline">
              le programme de la semaine
            </Link>
            .
          </p>
        )}
      </section>

      {/* ── Je veux aider ────────────────────────────────────────────── */}
      <section id="agir" aria-labelledby="titre-agir" className="scroll-mt-20 border-y border-sable bg-creme-fonce/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-coeur">Je veux aider</p>
              <h2 id="titre-agir" className="mt-1 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Le quartier a besoin de vous
              </h2>
              <p className="mt-2 max-w-2xl text-lg text-encre-douce">
                Une heure par mois ou chaque semaine, avec vos mains, vos dons ou votre commerce.
              </p>
            </div>
            <Link href="/aider" className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
              Toutes les façons d’aider
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FACONS_D_AIDER.map((f) => (
              <li key={f.href}>
                <Link
                  href={f.href}
                  className="group flex h-full flex-col rounded-3xl border border-sable bg-papier p-6 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coeur-pale text-coeur">
                    <f.icone className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="mt-5 font-display text-xl font-semibold leading-tight">{f.titre}</span>
                  <span className="mt-1.5 flex-1 leading-relaxed text-encre-douce">{f.texte}</span>
                  <ArrowRight className="mt-4 h-5 w-5 text-coeur transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Les paroisses ────────────────────────────────────────────── */}
      <section aria-labelledby="titre-paroisses" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-6 rounded-[2rem] border border-sable bg-papier p-6 shadow-douce sm:p-8 md:flex-row md:items-center">
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-[#EFEDF7] text-[#4E4592]">
            <Church className="h-8 w-8" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="titre-paroisses" className="font-display text-3xl font-semibold tracking-tight">
              Les paroisses du cœur de Paris
            </h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-encre-douce">
              De Saint-Eustache à Notre-Dame, de Saint-Merry à Saint-Gervais : leurs accueils, leurs repas, leurs maraudes,
              et un canal ouvert aux associations et aux habitants.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
            <Link href="/paroisses" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <Church className="h-4 w-4" aria-hidden />
              Leurs accueils
            </Link>
            <Link href="/echanges?canal=paroisses" className={`${BOUTON_CONTOUR} py-2.5 text-sm`}>
              <MessagesSquare className="h-4 w-4" aria-hidden />
              Dialoguer avec elles
            </Link>
          </div>
        </div>
      </section>

      {/* ── Intentions de prière ─────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <Link
          href="/prieres"
          className="group relative block overflow-hidden rounded-[2rem] bg-encre p-8 text-white shadow-douce transition hover:bg-[#2f2725]"
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(45%_70%_at_88%_40%,rgb(238_186_74/0.35),transparent_70%)]"
          />
          <Bougie className="absolute bottom-0 right-8 h-40 w-auto opacity-95 sm:right-16 sm:h-48" />
          <div className="relative max-w-md">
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
