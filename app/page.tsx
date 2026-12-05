import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CalendarHeart,
  Church,
  Clock,
  Footprints,
  HandCoins,
  HandHeart,
  Map,
  MapPin,
  Megaphone,
  MessagesSquare,
  Phone,
  Search,
} from "lucide-react";
import Toits from "@/components/brand/Toits";
import BanniereNoel from "@/components/noel/BanniereNoel";
import { genreAction } from "@/components/carte/lieux";
import { PastilleCategorie, StatutAction } from "@/components/ui/CarteAction";
import { evenementsAVenir } from "@/data/evenements";
import { getActionsCoeur } from "@/lib/initiatives";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours, JOURS, plageHoraire } from "@/lib/time";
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
    return { titre: "Aujourd’hui", jour: instant.jour, actions: tries.slice(0, 6).map((a) => ({ a, s: statut(a) })), instant };
  }

  // Tard le soir : on montre déjà le programme du lendemain.
  const demain = JOURS[(JOURS.indexOf(instant.jour) + 1) % 7];
  const deDemain = actions.filter((a) => aLieuLe(a, demain, instant.mois)).sort(compareHoraire);
  return { titre: "Demain", jour: demain, actions: deDemain.slice(0, 6).map((a) => ({ a, s: null as StatutAction })), instant };
}

const NUMEROS = [
  { n: "115", t: "Mise à l’abri" },
  { n: "15", t: "Urgence médicale" },
  { n: "112", t: "Tout téléphone" },
];

const FACONS_D_AIDER = [
  { href: "/aider#maraudes", icone: Footprints, titre: "Participer à des maraudes" },
  { href: "/evenements", icone: CalendarHeart, titre: "Participer à un événement" },
  { href: "/aider#donner", icone: HandCoins, titre: "Devenir donateur" },
  { href: "/aider#organisme", icone: Building2, titre: "M’inscrire en tant qu’organisme" },
];

/** Petit titre en capitales des sections. */
const SURTITRE = "text-[13px] font-bold uppercase tracking-[0.14em]";
const TITRE_SECTION = "font-display text-[25px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[32px]";
const PUCE =
  "inline-flex h-[42px] items-center gap-2 rounded-full border border-sable-fonce bg-papier px-4 text-[15px] font-bold text-encre transition-colors hover:border-or hover:bg-or-pale";

function StatutMaraude({ s }: { s: StatutAction }) {
  if (s === "en-cours")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sauge-pale px-[9px] py-0.5 text-[12.5px] font-bold text-sauge-fonce">
        <span className="h-1.5 w-1.5 rounded-full bg-sauge" aria-hidden />
        En ce moment
      </span>
    );
  if (s === "bientot")
    return <span className="rounded-full bg-or-clair px-[9px] py-0.5 text-[12.5px] font-bold text-or-sombre">Bientôt</span>;
  return null;
}

export default async function Accueil() {
  const { actions } = await getActionsCoeur();
  // Sur l'accueil, les maraudes seulement : les lieux d'accueil se trouvent par « Trouver une aide ».
  const programme = programmeDuJour(actions.filter((a) => genreAction(a) === "maraude"));
  const { instant } = programme;
  const [prochain] = evenementsAVenir(instant);
  const quartiers = [...QUARTIERS.slice(0, 5), "Les îles"];

  return (
    <>
      {/* ── Le premier écran, sur la nuit ───────────────────────────────
          La formule en deux temps (la première phrase en petit, « Ensemble,
          veillons… » en grand), les quartiers en signature, les deux portes, les numéros d'urgence et les toits.
          Il remplit l'écran ; l'aube fait ensuite le passage vers le clair. */}
      <section className="premier-ecran flex flex-col overflow-hidden bg-nuit text-center text-white">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-5 px-5 pb-4 pt-5 sm:gap-8 sm:pt-7 sm:pt-12 lg:gap-[clamp(1rem,3.2svh,2rem)] lg:py-[clamp(0.75rem,3svh,2.5rem)]">
          <div className="flex flex-col items-center gap-3 sm:gap-6 lg:gap-[clamp(0.6rem,2.4svh,1.5rem)]">
            <p className="font-display text-[15px] font-bold leading-[1.35] tracking-[-0.01em] sm:text-[22px] lg:text-[clamp(17px,2.9svh,22px)]">
              De Châtelet à Notre-Dame,
              <br className="sm:hidden" /> sous les pierres du vieux Paris
              <br />
              <span className="text-or-vif">bat un cœur fraternel.</span>
            </p>
            <h1 className="max-w-[350px] text-balance font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:max-w-3xl sm:text-[3.4rem] lg:text-[clamp(2.4rem,7svh,4rem)]">
              Ensemble, veillons sur ceux qui vivent dans nos rues.
            </h1>
            <span className="h-0.5 w-7 rounded-full bg-or" aria-hidden />
            <p className="font-display text-[13px] font-bold leading-[1.6] sm:text-base">
              {quartiers.slice(0, 3).join(" · ")}
              <br className="sm:hidden" />
              <span className="hidden sm:inline"> · </span>
              {quartiers.slice(3).join(" · ")}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:max-w-2xl sm:flex-row sm:gap-3">
            <Link
              href="/aide"
              className="flex h-[68px] items-center sm:h-[76px] lg:h-[clamp(56px,9.5svh,76px)] justify-center gap-3 rounded-full bg-or text-[21px] sm:text-[23px] font-extrabold tracking-[-0.01em] text-nuit shadow-[0_18px_36px_-14px_rgb(238_186_74/0.65)] transition-colors hover:bg-or-vif sm:flex-[1.4]"
            >
              <Search className="h-7 w-7" strokeWidth={2.4} aria-hidden />
              Trouver une aide
            </Link>
            <Link
              href="/aider"
              className="flex h-[50px] items-center justify-center gap-2.5 rounded-full border border-white/30 bg-white/[0.06] text-[17px] sm:text-[18px] font-bold text-white transition-colors hover:border-white/50 hover:bg-white/[0.12] sm:h-[76px] sm:flex-1 lg:h-[clamp(56px,9.5svh,76px)]"
            >
              <HandHeart className="h-[22px] w-[22px]" aria-hidden />
              Je veux servir
            </Link>
          </div>
          <div className="flex w-full max-w-md flex-col gap-2 pt-1">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-nuit-texte">Numéros d’urgence</h2>
            <div className="grid grid-cols-3 gap-2">
              {NUMEROS.map((u) => (
                <a
                  key={u.n}
                  href={`tel:${u.n}`}
                  className="flex flex-col items-center gap-1 rounded-2xl border border-white/15 bg-white/[0.06] px-1 py-2.5 transition-colors hover:border-white/30 hover:bg-white/[0.12]"
                >
                  <span className="flex items-center gap-1.5 text-[22px] font-bold leading-none">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-coeur" aria-hidden>
                      <Phone className="h-3 w-3" />
                    </span>
                    {u.n}
                  </span>
                  <span className="text-[12.5px] text-nuit-texte">{u.t}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
        <Toits className="hidden sm:block" />
        {/* Téléphone : la silhouette de Paris en scène (Notre-Dame, tour Saint-Jacques, la lune, les fenêtres allumées). */}
        <div aria-hidden className="bg-[linear-gradient(180deg,#15203B_0%,#1C2A4F_100%)] sm:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/toits-paris.svg" alt="" width={390} height={132} className="mx-auto block h-auto w-full max-w-[520px]" />
        </div>
      </section>
      {/* L'aube : de la nuit des toits au crème de la page. */}
      <div aria-hidden className="h-[150px] bg-[linear-gradient(180deg,#0B1428_0%,#2B2F55_22%,#7A5A78_48%,#E8B89A_76%,#FFFAF2_100%)]" />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* ── L'événement à venir ──────────────────────────────────────── */}
        {prochain && (
          <section aria-labelledby="titre-evenement" className="pt-2 sm:pt-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="titre-evenement" className={`inline-flex items-center gap-2 ${SURTITRE} text-coeur`}>
                <CalendarHeart className="h-4 w-4" aria-hidden />
                L’événement à venir
              </h2>
              <Link href="/evenements" className="text-sm font-bold text-coeur hover:text-coeur-fonce">
                Tous les événements
              </Link>
            </div>
            {prochain.noel ? (
              <BanniereNoel instant={instant} />
            ) : (
              <Link
                href={prochain.href}
                className="flex flex-col gap-3 rounded-3xl bg-nuit p-[18px] text-white shadow-[0_16px_32px_-18px_rgb(21_32_59/0.7)] sm:p-7"
              >
                <span className="font-display text-[21px] font-bold leading-tight tracking-[-0.01em] sm:text-3xl">{prochain.titre}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                  <span className="inline-flex items-center gap-1.5 first-letter:uppercase">
                    <Clock className="h-4 w-4 text-or-vif" aria-hidden />
                    <strong className="font-bold">{prochain.dateEnLettres}</strong>
                    {prochain.horaires && `, ${prochain.horaires}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-or-vif" aria-hidden />
                    {prochain.lieu}
                  </span>
                </span>
                <span className="text-[15px] leading-[1.45] text-nuit-pale">{prochain.resume}</span>
                <span className="mt-1 flex h-12 items-center justify-center gap-2 rounded-full bg-or text-base font-bold text-nuit sm:w-60">
                  Je participe
                  <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
                </span>
              </Link>
            )}
          </section>
        )}

        {/* ── Les maraudes du jour ─────────────────────────────────────── */}
        <section aria-labelledby="titre-maraudes" className="pt-9 sm:pt-14">
          <p className={`${SURTITRE} text-coeur`}>
            {programme.titre}, {programme.jour.toLowerCase()}
          </p>
          <h2 id="titre-maraudes" className={`mt-1 ${TITRE_SECTION}`}>
            Les maraudes du jour
          </h2>
          <div className="my-3.5 flex flex-wrap gap-2">
            <Link href="/horaires" className={PUCE}>
              <CalendarClock className="h-[17px] w-[17px]" aria-hidden />
              Toute la semaine
            </Link>
            <Link href={`/carte?couche=maraude&jour=${programme.jour}`} className={PUCE}>
              <Map className="h-[17px] w-[17px]" aria-hidden />
              Sur la carte
            </Link>
          </div>
          {programme.actions.length > 0 ? (
            <ul className="grid grid-cols-1 overflow-hidden rounded-[22px] border border-sable bg-papier md:grid-cols-2">
              {programme.actions.map(({ a, s }) => (
                <li
                  key={a.id}
                  className="border-b border-sable last:border-b-0 md:odd:border-r md:[&:last-child:nth-child(odd)]:col-span-2 md:[&:last-child:nth-child(odd)]:border-r-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <Link href={`/action/${a.id}`} className="group flex h-full gap-3 px-3.5 py-4 text-encre transition-colors hover:bg-creme">
                    <PastilleCategorie action={a} className="h-10 w-10 rounded-xl" />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-base font-bold leading-[1.25] group-hover:text-coeur">{a.nom}</span>
                      <span className="text-sm text-encre-douce">{a.association}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                        <StatutMaraude s={s} />
                        <span className="inline-flex items-center gap-[5px] font-semibold">
                          <Clock className="h-[15px] w-[15px] text-or-fonce" aria-hidden />
                          {plageHoraire(a)}
                        </span>
                      </span>
                      <span className="inline-flex items-start gap-[5px] text-sm">
                        <MapPin className="mt-0.5 h-[15px] w-[15px] flex-shrink-0 text-or-fonce" aria-hidden />
                        {a.adresse}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[22px] border border-dashed border-sable-fonce p-6 text-center text-encre-douce">
              Aucune maraude n’est encore inscrite pour ce jour. Consultez{" "}
              <Link href="/horaires" className="font-semibold text-coeur hover:underline">
                le programme de la semaine
              </Link>
              .
            </p>
          )}
        </section>
      </div>

      {/* ── Je veux aider ────────────────────────────────────────────── */}
      <section id="agir" aria-labelledby="titre-agir" className="mt-10 scroll-mt-20 border-y border-sable bg-creme-fonce sm:mt-16">
        <div className="mx-auto max-w-6xl px-4 pb-[34px] pt-8 sm:px-6 sm:py-14">
          <p className={`${SURTITRE} text-coeur`}>Je veux aider</p>
          <h2 id="titre-agir" className={`mt-1 ${TITRE_SECTION}`}>
            Le quartier a besoin de vous
          </h2>
          <Link href="/aider" className="mt-2.5 inline-flex items-center gap-1.5 text-[15px] font-bold text-coeur hover:text-coeur-fonce">
            Toutes les façons d’aider
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
            {FACONS_D_AIDER.map((f) => (
              <li key={f.href}>
                <Link
                  href={f.href}
                  className="group flex h-full min-h-[128px] flex-col justify-between gap-3.5 rounded-[20px] border border-sable bg-papier p-4 text-encre transition hover:-translate-y-0.5 hover:border-or/70"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-coeur-pale text-coeur">
                    <f.icone className="h-[22px] w-[22px]" aria-hidden />
                  </span>
                  <span className="font-display text-base font-bold leading-[1.2] tracking-[-0.01em] group-hover:text-coeur">{f.titre}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-3 px-4 pt-8 sm:px-6 sm:pt-14 md:grid-cols-2 md:gap-4">
        {/* ── Les paroisses ────────────────────────────────────────────── */}
        <section aria-labelledby="titre-paroisses" className="flex flex-col gap-4 rounded-3xl border border-sable bg-papier p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-[52px] w-[52px] flex-shrink-0 items-center justify-center rounded-2xl bg-paroisse-pale text-paroisse">
              <Church className="h-[26px] w-[26px]" aria-hidden />
            </span>
            <h2 id="titre-paroisses" className="font-display text-[22px] font-bold leading-[1.15] tracking-[-0.01em]">
              Les paroisses du cœur de Paris
            </h2>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Link
              href="/paroisses"
              className="flex h-[46px] items-center justify-center gap-2 rounded-full border border-sable-fonce text-[15px] font-bold text-encre transition-colors hover:border-paroisse"
            >
              <Church className="h-[17px] w-[17px] text-paroisse" aria-hidden />
              Leurs accueils
            </Link>
            <Link
              href="/echanges/paroisses"
              className="flex h-[46px] items-center justify-center gap-2 rounded-full border border-sable-fonce text-[15px] font-bold text-encre transition-colors hover:border-paroisse"
            >
              <MessagesSquare className="h-[17px] w-[17px] text-paroisse" aria-hidden />
              Dialoguer
            </Link>
          </div>
        </section>

        {/* ── Intentions de prière ─────────────────────────────────────── */}
        <Link
          href="/prieres"
          className="group relative flex flex-col justify-center gap-3.5 overflow-hidden rounded-3xl bg-encre px-5 py-[22px] text-white transition-colors hover:bg-[#2f2725]"
        >
          <svg viewBox="0 0 40 90" className="absolute bottom-0 right-[22px] h-[90px] w-10" aria-hidden>
            <path className="flamme" d="M20 4c5 8 9 13 9 19a9 9 0 0 1-18 0c0-6 4-11 9-19z" fill="#EEBA4A" />
            <path className="flamme" d="M20 14c2.4 4 4 6.5 4 9.4a4 4 0 0 1-8 0c0-2.9 1.6-5.4 4-9.4z" fill="#FEE74B" />
            <rect x="10" y="38" width="20" height="52" rx="3" fill="#FBF1E1" />
          </svg>
          <span className="max-w-[250px] font-display text-[22px] font-bold leading-[1.15] tracking-[-0.01em]">
            Déposer une intention de prière
          </span>
          <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-or-vif">
            Allumer une bougie
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      </div>

      {/* ── Envoi ─────────────────────────────────────────────────────── */}
      <section className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-5 pb-10 pt-11 text-center sm:pb-14 sm:pt-16">
        <p className="font-display text-[22px] font-extrabold leading-[1.3] tracking-[-0.015em] text-encre sm:text-[28px]">
          Ici, personne n’est de passage&nbsp;:<br />
          chacun est attendu.
        </p>
        <Link
          href="/signaler"
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-coeur text-base font-bold text-white shadow-[0_12px_28px_-14px_rgb(201_36_44/0.6)] transition-colors hover:bg-coeur-fonce"
        >
          <Megaphone className="h-[18px] w-[18px]" aria-hidden />
          Signaler un besoin
        </Link>
        <Link
          href="/echanges"
          className="flex h-[50px] w-full items-center justify-center rounded-full border border-sable-fonce bg-papier text-base font-bold text-encre transition-colors hover:border-or hover:bg-or-pale"
        >
          Rejoindre les acteurs du quartier
        </Link>
      </section>
    </>
  );
}
