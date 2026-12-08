import { Caveat } from "next/font/google";
import Link from "next/link";
import { CalendarDays, ChevronRight, Clock, HeartHandshake, MapPin, Phone, Search, Send } from "lucide-react";
import Toits from "@/components/brand/Toits";
import { couvertureDuSoir, periodeDuMoment } from "@/data/coordination";
import { lireCoordination } from "@/lib/communaute";
import { genreAction } from "@/components/carte/lieux";
import { PastilleCategorie, StatutAction } from "@/components/ui/CarteAction";
import { getActionsCoeur } from "@/lib/initiatives";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours, JOURS, plageHoraire } from "@/lib/time";
import { Maraude } from "@/types/maraude";

const ecritureMain = Caveat({ subsets: ["latin"], weight: ["600"], display: "swap" });

// La pastille « lieux sans passage » suit les itinéraires annoncés au fil de la soirée.
export const dynamic = "force-dynamic";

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

/** Les grandes tuiles de l'accueil : une couleur, une icône, un titre. */
const TUILE =
  "relative flex h-[clamp(132px,22svh,170px)] flex-col items-center justify-center gap-2.5 rounded-[22px] px-3 text-center shadow-[0_14px_26px_-16px_rgb(0_0_0/0.55)] transition-colors";
const TITRE_TUILE = "font-display text-[19px] font-extrabold leading-[1.15]";

/** La pastille de « Se coordonner » : les lieux clés où aucune équipe n'a annoncé passer. */
async function lieuxSansPassage(): Promise<string> {
  try {
    const { messages } = await lireCoordination("fil");
    const { equipes, lieuxSansPassage } = couvertureDuSoir(messages, Date.now(), periodeDuMoment());
    // Personne n'a encore rien annoncé : pas de chiffre alarmant, la page Coordination l'explique.
    if (equipes.length === 0) return "";
    const n = lieuxSansPassage.length;
    return n > 0 ? `${n} ${n > 1 ? "lieux" : "lieu"} sans passage` : "";
  } catch {
    return "";
  }
}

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
  const alerteCoordination = await lieuxSansPassage();

  return (
    <>
      {/* ── Le premier écran, sur la nuit ───────────────────────────────
          Choix de Carlito (8 décembre 2026) : la formule en petit ; en haut « Trouver une aide » (or)
          et « Se coordonner » (vert) ; dessous, en grand, « Signaler au Samu social » (violet, pour ne
          pas le confondre avec le rouge des numéros d'urgence) ; « Programme » en simple lien
          (il est déjà dans la barre du bas). Couleurs franches, titres seuls. */}
      <section className="premier-ecran flex flex-col bg-nuit text-white">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 px-4 pb-3 pt-4 sm:max-w-2xl sm:gap-4 sm:px-6 sm:py-6">
          {/* La formule écrite à la main (Caveat), en une seule taille : choix de Carlito, 8 décembre 2026. */}
          <h1 className={`${ecritureMain.className} mx-auto mb-3 max-w-[350px] text-balance text-center text-[28px] font-semibold leading-[1.15] text-white sm:max-w-xl sm:text-[34px]`}>
            <span className="block">Dans le cœur de Paris,</span>
            Veillons <span className="text-or-vif">ensemble</span> sur nos amis qui vivent dans la rue.
          </h1>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Link href="/aide" className={`${TUILE} bg-or text-nuit hover:bg-or-vif`}>
              <Search className="h-10 w-10" strokeWidth={2.2} aria-hidden />
              <span className={TITRE_TUILE}>Trouver une aide</span>
            </Link>
            <Link href="/coordination" className={`${TUILE} bg-[#1E8A5A] text-white hover:bg-[#23996A]`}>
              <HeartHandshake className="h-10 w-10" strokeWidth={2.2} aria-hidden />
              <span className={TITRE_TUILE}>Se coordonner</span>
              {alerteCoordination && (
                <span className="absolute right-3 top-3 rounded-full bg-white px-2 py-0.5 text-[11.5px] font-extrabold text-coeur">
                  {alerteCoordination}
                </span>
              )}
            </Link>
          </div>
          <Link
            href="/coordination/samu-social"
            className="flex h-[clamp(108px,17svh,132px)] items-center gap-4 rounded-[22px] bg-[#6B48C8] px-5 text-white shadow-[0_14px_26px_-16px_rgb(0_0_0/0.55)] transition-colors hover:bg-[#7854D4] sm:justify-center"
          >
            <Send className="h-11 w-11 shrink-0" strokeWidth={2.2} aria-hidden />
            <span className="flex flex-col gap-1">
              <span className="font-display text-[23px] font-extrabold leading-[1.15] sm:text-[26px]">Signaler au Samu social</span>
              <span className="text-[13.5px] font-semibold opacity-85">Une personne vous inquiète</span>
            </span>
          </Link>
          <Link href="/programme" className="mt-1 flex items-center justify-center gap-2 py-2 text-[15px] font-bold text-white/75 transition-colors hover:text-white">
            <CalendarDays className="h-[18px] w-[18px]" aria-hidden /> Programme des maraudes <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {/* La silhouette de Paris, puis les numéros d'urgence à part : pour un danger, on appelle. */}
        {/* Sur un petit écran, les toits s'effacent pour laisser les numéros d'urgence visibles sans défiler. */}
        <div aria-hidden className="flex h-[clamp(0px,calc(100svh-700px),110px)] items-end justify-center overflow-hidden sm:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/toits-paris.svg" alt="" width={390} height={100} className="block h-auto w-full max-w-[520px]" />
        </div>
        <Toits className="hidden sm:block" />
        <div className="border-t border-white/10 bg-[#0E1630]">
          <div className="mx-auto flex w-full max-w-md items-center gap-2 px-4 py-2.5 sm:max-w-xl">
            <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#FF8A6B]">Danger</span>
            {NUMEROS.map((u) => (
              <a
                key={u.n}
                href={`tel:${u.n}`}
                aria-label={`Appeler le ${u.n}, ${u.t}`}
                title={u.t}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-coeur text-[15.5px] font-extrabold text-white transition-colors hover:bg-coeur-fonce"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden /> {u.n}
                <span className="text-[11px] font-semibold opacity-85">{u.c}</span>
              </a>
            ))}
          </div>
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
