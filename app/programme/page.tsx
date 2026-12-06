import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Map as IconeCarte, MapPin, Phone, Repeat } from "lucide-react";
import { genreAction } from "@/components/carte/lieux";
import { getActionsCoeur } from "@/lib/initiatives";
import {
  aLieuLe,
  commenceBientot,
  formatHeure,
  instantParis,
  isEnCours,
  isEnSaison,
  JOURS,
  plagesDuJour,
  type InstantParis,
} from "@/lib/time";
import { Jour, Maraude } from "@/types/maraude";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Programme des maraudes",
  description: "Les maraudes de la semaine au cœur de Paris, jour par jour : qui part, à quelle heure, et d’où.",
};

const formatDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
const formatJourCourt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" });

const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** L'heure de départ et l'heure de retour d'une maraude, ce jour-là (null si inconnues). */
function horaireDuJour(a: Maraude, jour: Jour): { debut: string | null; fin: string | null } {
  if (a.plages) {
    const [p] = plagesDuJour(a, jour);
    return p ? { debut: hhmm(p[0]), fin: hhmm(p[1]) } : { debut: null, fin: null };
  }
  return { debut: a.horaire_debut ?? null, fin: a.horaire_fin ?? null };
}

function minutes(h: string | null): number {
  if (!h) return 24 * 60 + 1;
  const [hh, mm] = h.split(":").map(Number);
  return hh * 60 + (mm || 0);
}

type Statut = "en-cours" | "bientot" | "terminee" | null;

interface Ligne {
  a: Maraude;
  debut: string | null;
  fin: string | null;
  statut: Statut;
}

interface JourProgramme {
  jour: Jour;
  /** « Ce soir », « Demain », « Mardi » */
  titre: string;
  date: string;
  quantieme: string;
  lignes: Ligne[];
}

/** Les sept jours à venir, en commençant par aujourd'hui. */
function semaine(maraudes: Maraude[], instant: InstantParis, quotidiennes: Set<number>): JourProgramme[] {
  const idx = JOURS.indexOf(instant.jour);
  // Midi à Paris, pour ne pas changer de jour avec le fuseau du serveur.
  const base = Date.UTC(instant.annee, instant.mois - 1, instant.quantieme, 11);
  return Array.from({ length: 7 }, (_, i) => {
    const jour = JOURS[(idx + i) % 7];
    const date = new Date(base + i * 86_400_000);
    const mois = Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: "Europe/Paris" }).format(date));
    const lignes = maraudes
      .filter((a) => !quotidiennes.has(a.id) && aLieuLe(a, jour, mois))
      .map((a) => {
        const { debut, fin } = horaireDuJour(a, jour);
        const statut: Statut = i === 0 ? statutDuJour(a, debut, fin, instant) : null;
        return { a, debut, fin, statut };
      })
      .sort((x, y) => minutes(x.debut) - minutes(y.debut) || x.a.nom.localeCompare(y.a.nom, "fr"));
    return {
      jour,
      titre: i === 0 ? "Aujourd’hui" : i === 1 ? "Demain" : jour,
      date: `${jour} ${formatDate.format(date)}`,
      quantieme: formatJourCourt.format(date),
      lignes,
    };
  });
}

/** Aujourd'hui : en ce moment, bientôt, ou déjà rentrée (heure de retour passée). */
function statutDuJour(a: Maraude, debut: string | null, fin: string | null, instant: InstantParis): Statut {
  if (isEnCours(a, instant)) return "en-cours";
  if (commenceBientot(a, instant)) return "bientot";
  if (!debut) return null;
  const d = minutes(debut);
  // Sans heure de retour, on compte deux heures de tournée ; une fin « après minuit » finit le lendemain.
  const f = fin ? minutes(fin) : d + 120;
  if (f <= d) return null;
  return instant.minutes >= f ? "terminee" : null;
}

/** Ce que l'horaire en clair ajoute aux heures : fréquence, rendez-vous, appel préalable… */
const PRECISION = /\b(sur|fois|mois|selon|voir|confirmer|préalable|appeler|dates?|départ|rendez-vous|RDV|inscription)\b/i;

const ABREGE: Record<Jour, string> = {
  Lundi: "Lun",
  Mardi: "Mar",
  Mercredi: "Mer",
  Jeudi: "Jeu",
  Vendredi: "Ven",
  Samedi: "Sam",
  Dimanche: "Dim",
};

function Statut({ s }: { s: Statut }) {
  if (s === "en-cours")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sauge-pale px-2 py-0.5 text-[12.5px] font-bold text-sauge-fonce">
        <span className="h-1.5 w-1.5 rounded-full bg-sauge" aria-hidden />
        En ce moment
      </span>
    );
  if (s === "bientot") return <span className="rounded-full bg-or-clair px-2 py-0.5 text-[12.5px] font-bold text-or-sombre">Bientôt</span>;
  if (s === "terminee") return <span className="rounded-full bg-sable px-2 py-0.5 text-[12.5px] font-bold text-encre-douce">Terminée</span>;
  return null;
}

/** Une maraude : l'heure à gauche, en grand ; qui, et d'où, à droite. */
function LigneMaraude({ l }: { l: Ligne }) {
  const { a, debut, fin, statut } = l;
  return (
    <li className={`border-b border-sable last:border-b-0 ${statut === "terminee" ? "opacity-60" : ""}`}>
      <Link
        href={`/action/${a.id}`}
        className="group grid grid-cols-[4.25rem_1fr] gap-3 px-3.5 py-3.5 transition-colors hover:bg-creme sm:grid-cols-[5rem_1fr] sm:px-5 xl:grid-cols-1 xl:gap-1.5 xl:px-3 xl:py-3"
      >
        <span className="flex flex-col pt-px xl:flex-row xl:items-baseline xl:gap-1.5">
          {debut ? (
            <>
              <span className="font-display text-[19px] font-extrabold leading-none tracking-[-0.02em] text-nuit">{formatHeure(debut)}</span>
              {fin && <span className="mt-1 text-[13px] font-semibold text-encre-douce xl:mt-0">→ {formatHeure(fin)}</span>}
            </>
          ) : (
            <span className="text-[13px] font-bold leading-tight text-encre-douce">Heure à confirmer</span>
          )}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[16px] font-bold leading-snug text-encre group-hover:text-coeur xl:text-[14.5px]">{a.nom}</span>
            <Statut s={statut} />
          </span>
          <span className="text-[14px] text-encre-douce xl:text-[13px]">{a.association}</span>
          <span className="mt-0.5 inline-flex items-start gap-1.5 text-[14px] text-encre xl:text-[13px]">
            <MapPin className="mt-[3px] h-[14px] w-[14px] flex-shrink-0 text-or-fonce" aria-hidden />
            {a.adresse}
          </span>
          {a.horaire && (!debut || PRECISION.test(a.horaire)) && (
            <span className="mt-0.5 text-[13.5px] italic text-encre-douce xl:text-[12.5px]">{a.horaire}</span>
          )}
        </span>
      </Link>
    </li>
  );
}

/** Les maraudes sans jour fixe, ou de tous les jours : une ligne simple, sans heure. */
function LigneLibre({ a }: { a: Maraude }) {
  return (
    <li className="border-b border-sable last:border-b-0">
      <Link href={`/action/${a.id}`} className="group flex flex-col gap-0.5 px-3.5 py-3 transition-colors hover:bg-creme sm:px-5">
        <span className="text-[15.5px] font-bold leading-snug text-encre group-hover:text-coeur">{a.nom}</span>
        <span className="text-[14px] text-encre-douce">{a.association}</span>
        <span className="mt-0.5 inline-flex items-start gap-1.5 text-[14px] text-encre">
          <Clock className="mt-[3px] h-[14px] w-[14px] flex-shrink-0 text-or-fonce" aria-hidden />
          {a.horaire}
        </span>
      </Link>
    </li>
  );
}

const CADRE = "overflow-hidden rounded-[20px] border border-sable bg-papier";

export default async function PageProgramme() {
  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  const maraudes = actions.filter((a) => genreAction(a) === "maraude" && isEnSaison(a, instant.mois));
  // Tous les jours, sans heure (équipes mobiles sur appel) : une seule fois, en tête.
  const quotidiennes = maraudes.filter((a) => a.jours.length === 7 && !a.horaire_debut && !a.plages);
  const sansJour = maraudes.filter((a) => a.jours.length === 0).sort((x, y) => x.nom.localeCompare(y.nom, "fr"));
  const jours = semaine(maraudes, instant, new Set(quotidiennes.map((a) => a.id)));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6 xl:max-w-7xl">
      <header className="hidden pt-8 lg:block">
        <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre">Programme des maraudes</h1>
        <p className="mt-1.5 text-[16px] text-encre-douce">Les sept prochains jours, à partir d’aujourd’hui. Touchez une maraude pour sa fiche complète.</p>
      </header>
      <h1 className="sr-only lg:hidden">Programme des maraudes</h1>

      {/* Les sept jours, pour sauter à l'un d'eux. */}
      <nav
        aria-label="Aller au jour"
        className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 border-b border-sable bg-creme/95 px-3 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:top-[72px] lg:mt-4 xl:hidden"
      >
        <ol className="grid grid-cols-7 gap-1">
          {jours.map((j, i) => (
            <li key={j.jour}>
              <a
                href={`#${j.jour.toLowerCase()}`}
                className={`flex flex-col items-center rounded-xl py-1.5 transition-colors ${
                  i === 0 ? "bg-nuit text-white" : "text-encre hover:bg-papier"
                }`}
              >
                <span className={`text-[11.5px] font-bold uppercase tracking-[0.06em] ${i === 0 ? "text-or" : "text-encre-douce"}`}>{ABREGE[j.jour]}</span>
                <span className="font-display text-[18px] font-extrabold leading-tight">{j.quantieme}</span>
                <span
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full ${j.lignes.length ? (i === 0 ? "bg-or" : "bg-coeur") : "bg-transparent"}`}
                  aria-label={j.lignes.length ? `${j.lignes.length} maraude${j.lignes.length > 1 ? "s" : ""}` : "aucune maraude"}
                />
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-4 flex flex-col gap-6 xl:mt-6">
        {quotidiennes.length > 0 && (
          <section aria-labelledby="tous-les-jours" className="rounded-[20px] bg-nuit p-3.5 text-white sm:p-4">
            <h2 id="tous-les-jours" className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-or">
              <Repeat className="h-4 w-4" aria-hidden />
              Tous les jours, sur appel
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {quotidiennes.map((a) => (
                <li key={a.id} className="flex items-center gap-3">
                  <Link href={`/action/${a.id}`} className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-bold leading-snug">{a.nom}</span>
                    <span className="block text-[13.5px] leading-snug text-nuit-texte">{a.horaire}</span>
                  </Link>
                  <a
                    href="tel:115"
                    className="inline-flex h-10 flex-shrink-0 items-center gap-1.5 rounded-full bg-coeur px-3.5 text-[15px] font-bold text-white hover:bg-coeur-fonce"
                  >
                    <Phone className="h-4 w-4" aria-hidden />
                    115
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Sur grand écran, la semaine entière d'un coup d'œil : un jour par colonne. */}
        <div className="flex flex-col gap-6 xl:grid xl:grid-cols-7 xl:items-start xl:gap-3">
          {jours.map((j, i) => (
            <section key={j.jour} id={j.jour.toLowerCase()} aria-labelledby={`titre-${j.jour}`} className="scroll-mt-[calc(9.5rem+env(safe-area-inset-top))]">
              <div className="mb-2 flex items-end justify-between gap-3 px-1 xl:min-h-[3.25rem] xl:gap-1.5">
                <h2 id={`titre-${j.jour}`} className="flex flex-col">
                  <span className={`text-[12.5px] font-bold uppercase tracking-[0.12em] ${i === 0 ? "text-coeur" : "text-encre-douce"}`}>
                    {i < 2 ? j.titre : `${j.lignes.length || "Aucune"} maraude${j.lignes.length > 1 ? "s" : ""}`}
                  </span>
                  <span className="font-display text-[21px] font-extrabold leading-tight tracking-[-0.015em] text-encre first-letter:uppercase xl:text-[16px]">
                    {j.date}
                  </span>
                </h2>
                {j.lignes.length > 0 && (
                  <Link
                    href={`/carte?couche=maraude&jour=${j.jour}`}
                    aria-label={`Les maraudes du ${j.jour.toLowerCase()} sur la carte`}
                    className="inline-flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full border border-sable-fonce bg-papier px-3 text-[13.5px] font-bold text-encre hover:border-or hover:bg-or-pale xl:w-9 xl:justify-center xl:px-0"
                  >
                    <IconeCarte className="h-4 w-4 text-coeur" aria-hidden />
                    <span className="xl:sr-only">Carte</span>
                  </Link>
                )}
              </div>
              {j.lignes.length > 0 ? (
                <ul className={CADRE}>
                  {j.lignes.map((l) => (
                    <LigneMaraude key={l.a.id} l={l} />
                  ))}
                </ul>
              ) : (
                <p className="rounded-[20px] border border-dashed border-sable-fonce px-4 py-3.5 text-[14.5px] text-encre-douce">
                  Aucune maraude inscrite ce jour-là.
                </p>
              )}
            </section>
          ))}
        </div>

        {sansJour.length > 0 && (
          <section aria-labelledby="sans-jour-fixe">
            <h2 id="sans-jour-fixe" className="mb-2 px-1 font-display text-[21px] font-extrabold leading-tight tracking-[-0.015em] text-encre">
              Sans jour fixe
              <span className="block font-sans text-[14px] font-normal tracking-normal text-encre-douce">Jours et lieux à demander à l’association.</span>
            </h2>
            <ul className={CADRE}>
              {sansJour.map((a) => (
                <LigneLibre key={a.id} a={a} />
              ))}
            </ul>
          </section>
        )}

        <p className="px-1 text-[13.5px] leading-relaxed text-encre-douce">
          Horaires donnés par les associations, qui peuvent changer : en cas de doute, contactez-les avant de partir. Une maraude manque ou a changé ?
          Ouvrez sa fiche et touchez « Signaler une erreur ».
        </p>
      </div>
    </div>
  );
}
