import Link from "next/link";
import { CalendarDays, ChevronRight, Clock, HeartHandshake, MapPin, Phone, Search, Send } from "lucide-react";
import Toits from "@/components/brand/Toits";
import { genreAction } from "@/components/carte/lieux";
import { PastilleCategorie, StatutAction } from "@/components/ui/CarteAction";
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
  { n: "115", t: "Mise à l’abri", c: "Abri" },
  { n: "15", t: "Urgence médicale", c: "Samu" },
  { n: "112", t: "Tout téléphone", c: "Urgences" },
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
  const quartiers = [...QUARTIERS.slice(0, 5), "Les îles"];

  return (
    <>
      {/* ── Le premier écran, sur la nuit ───────────────────────────────
          La formule choisie par Carlito le 7 décembre 2026 (« Dans le cœur de Paris, »
          en blanc, « ensemble » en or, « veillons ensemble… » en grand), les quartiers en signature, les trois boutons, les numéros d'urgence et les toits.
          Il remplit l'écran ; l'aube fait ensuite le passage vers le clair. */}
      <section className="premier-ecran flex flex-col overflow-hidden bg-nuit text-center text-white">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-5 pb-2 pt-[7svh] sm:gap-8 sm:pt-7 sm:pt-12 lg:gap-[clamp(1rem,3.2svh,2rem)] lg:py-[clamp(0.75rem,3svh,2.5rem)]">
          <div className="flex flex-col items-center gap-2.5 sm:gap-6 lg:gap-[clamp(0.6rem,2.4svh,1.5rem)]">
            <h1 className="flex max-w-[360px] flex-col items-center gap-2 text-balance font-display sm:max-w-3xl sm:gap-3">
              <span className="text-[18px] font-bold leading-[1.3] tracking-[-0.01em] text-white sm:text-[24px] lg:text-[clamp(18px,3.2svh,24px)]">
                Dans le cœur de Paris,
              </span>
              <span className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[3.1rem] lg:text-[clamp(2.2rem,6.2svh,3.5rem)]">
                Veillons <span className="text-or-vif">ensemble</span> sur nos amis qui vivent dans la rue.
              </span>
            </h1>
            <p className="text-[12.5px] font-semibold leading-[1.55] tracking-[0.01em] text-white/55 sm:text-[14px]">
              {quartiers.slice(0, 3).join(" · ")}
              <br className="sm:hidden" />
              <span className="hidden sm:inline"> · </span>
              {quartiers.slice(3).join(" · ")}
            </p>
          </div>
          {/* Les trois portes : « Trouver une aide » en or et en grand, puis les deux outils
              des maraudeurs côte à côte (sur ordinateur, les trois sur une ligne). */}
          <div className="flex w-full flex-col gap-2.5 sm:max-w-[54rem] sm:flex-row sm:gap-3">
            <Link
              href="/aide"
              className="flex h-[56px] items-center justify-center gap-2.5 rounded-full bg-or px-4 text-[17.5px] font-extrabold text-nuit shadow-[0_14px_30px_-14px_rgb(238_186_74/0.6)] transition-colors hover:bg-or-vif sm:h-[76px] sm:flex-1 sm:text-[17px] lg:h-[clamp(56px,9.5svh,76px)]"
            >
              <Search className="h-[21px] w-[21px]" strokeWidth={2.4} aria-hidden />
              Trouver une aide
            </Link>
            <div className="flex flex-col gap-2.5 sm:contents">
              <Link
                href="/coordination"
                className="flex h-[56px] items-center justify-center gap-2.5 rounded-full border border-white/30 bg-white/[0.06] px-4 text-[17.5px] font-bold text-white transition-colors hover:border-white/50 hover:bg-white/[0.12] sm:h-[76px] sm:flex-1 sm:text-[17px] lg:h-[clamp(56px,9.5svh,76px)]"
              >
                <HeartHandshake className="h-[21px] w-[21px] flex-shrink-0" aria-hidden />
                Se coordonner
              </Link>
              <Link
                href="/programme"
                className="flex h-[56px] items-center justify-center gap-2.5 rounded-full border border-white/30 bg-white/[0.06] px-4 text-[17.5px] font-bold text-white transition-colors hover:border-white/50 hover:bg-white/[0.12] sm:h-[76px] sm:flex-1 sm:text-[17px] lg:h-[clamp(56px,9.5svh,76px)]"
              >
                <CalendarDays className="h-[21px] w-[21px] flex-shrink-0" aria-hidden />
                <span className="lg:whitespace-nowrap">
                  Programme des maraudes
                </span>
              </Link>
            </div>
          </div>
          <div className="flex w-full flex-col gap-1.5">
            <h2 className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-nuit-texte/80">Numéros d’urgence</h2>
            <div className="grid grid-cols-3 gap-1.5 sm:mx-auto sm:max-w-md">
              {NUMEROS.map((u) => (
                <a
                  key={u.n}
                  href={`tel:${u.n}`}
                  aria-label={`Appeler le ${u.n}, ${u.t}`}
                  title={u.t}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2 transition-colors hover:border-white/30 hover:bg-white/[0.12]"
                >
                  <span className="flex items-center gap-1 text-[16px] font-bold leading-none">
                    <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-coeur" aria-hidden>
                      <Phone className="h-2.5 w-2.5" />
                    </span>
                    {u.n}
                  </span>
                  <span className="text-[11px] leading-[1.1] text-nuit-texte text-left">{u.c}</span>
                </a>
              ))}
            </div>
            <Link
              href="/coordination/samu-social"
              className="flex h-10 w-full items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] pl-1.5 pr-3 text-left transition-colors hover:border-white/30 hover:bg-white/[0.12] sm:mx-auto sm:max-w-md"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coeur" aria-hidden>
                <Send className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold leading-none">
                Signaler au Samu social
                <span className="ml-1.5 text-[12px] font-normal text-nuit-texte">appeler ou écrire</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-nuit-texte" aria-hidden />
            </Link>
          </div>
        </div>
        <Toits className="hidden sm:block" />
        {/* Téléphone : la silhouette de Paris en scène (Notre-Dame, tour Saint-Jacques, les fenêtres allumées). */}
        <div aria-hidden className="bg-[linear-gradient(180deg,#15203B_0%,#1C2A4F_100%)] sm:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/toits-paris.svg" alt="" width={390} height={100} className="mx-auto block h-auto w-full max-w-[520px]" />
        </div>
      </section>
      {/* L'aube : de la nuit des toits au crème de la page. */}
      <div aria-hidden className="h-[150px] bg-[linear-gradient(180deg,#0B1428_0%,#2B2F55_22%,#7A5A78_48%,#E8B89A_76%,#FFFAF2_100%)]" />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* ── Les maraudes du jour ─────────────────────────────────────── */}
        <section aria-labelledby="titre-maraudes" className="pt-2 sm:pt-6">
          <p className={`${SURTITRE} text-coeur`}>
            {programme.titre}, {programme.jour.toLowerCase()}
          </p>
          <h2 id="titre-maraudes" className={`mt-1 ${TITRE_SECTION}`}>
            {programme.titre === "Demain" ? "Les maraudes de demain" : "Les maraudes du jour"}
          </h2>
          <div className="my-3.5 flex flex-wrap gap-2">
            <Link href="/programme" className={PUCE}>
              <CalendarDays className="h-[17px] w-[17px]" aria-hidden />
              Toute la semaine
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
              <Link href="/programme" className="font-semibold text-coeur hover:underline">
                le programme de la semaine
              </Link>
              .
            </p>
          )}
        </section>
      </div>

      {/* ── Envoi ─────────────────────────────────────────────────────── */}
      <section className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-5 pb-10 pt-12 text-center sm:pb-14 sm:pt-16">
        <p className="font-display text-[22px] font-extrabold leading-[1.3] tracking-[-0.015em] text-encre sm:text-[28px]">
          Ici, personne n’est de passage&nbsp;:<br />
          chacun est attendu.
        </p>
      </section>
    </>
  );
}
