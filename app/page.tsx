import Link from "next/link";
import { CalendarDays, Phone, Clock, HeartHandshake, MapPin, Send, Signpost } from "lucide-react";
import InfoSignaler from "@/components/accueil/InfoSignaler";
import { NOM_APPLI } from "@/lib/marque";
import { maraudesDuSoir } from "@/data/maraudesInscrites";
import { lireCoordination, listerMaraudesInscrites } from "@/lib/communaute";
import { genreAction } from "@/components/carte/lieux";
import { PastilleCategorie, StatutAction } from "@/components/ui/CarteAction";
import { getActionsCoeur } from "@/lib/initiatives";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, isEnCours, JOURS, plageHoraire } from "@/lib/time";
import { Maraude } from "@/types/maraude";

// La pastille « lieux sans passage » suit les itinéraires annoncés au fil de la soirée.
export const dynamic = "force-dynamic";

function programmeDuJour(actions: Maraude[]) {
  const instant = instantParis();
  const statut = (a: Maraude): StatutAction => (isEnCours(a, instant) ? "en-cours" : commenceBientot(a, instant) ? "bientot" : null);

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

// Les numéros d'urgence de l'accueil, avec la situation qui les appelle (choix de Carlito, 8 décembre 2026).
const NUMEROS = [
  { n: "112", t: "Urgence vitale", s: "Danger pour sa vie · appel gratuit", fond: "bg-coeur" },
  { n: "115", t: "Mise à l’abri ce soir", s: "Samu social · appel gratuit", fond: "bg-nuit" },
];

/** Les actions de l'accueil, rangées par situation. */
function GROUPES(nbMaraudes: number, alerte: string) {
  return [
    {
      titre: "Devant une personne",
      liens: [
        { href: "/coordination/samu-social", Icone: Send, titre: "Signaler une situation inquiétante", sous: "Sans danger immédiat", plein: true, info: true },
        { href: "/aide", Icone: Signpost, titre: "Orienter vers une aide", sous: "" },
      ],
    },
    {
      titre: "Entre équipes",
      liens: [
        { href: "/coordination", Icone: HeartHandshake, titre: "Se coordonner entre maraudeurs", sous: alerte },
        {
          href: "/programme",
          Icone: CalendarDays,
          titre: "Programme des maraudes",
          sous: nbMaraudes > 0 ? `${nbMaraudes} maraude${nbMaraudes > 1 ? "s" : ""} aujourd’hui` : "Toute la semaine",
        },
      ],
    },
  ];
}

/** La pastille de « Se coordonner » : les lieux clés où aucune maraude ne passe ce soir. */
async function lieuxSansPassage(): Promise<string> {
  try {
    const [{ messages }, { maraudes: inscrites }] = await Promise.all([lireCoordination("fil"), listerMaraudesInscrites()]);
    const { maraudes, sansPassage } = maraudesDuSoir(inscrites, messages);
    // Aucune maraude ce soir : pas de chiffre alarmant, la page Coordination l'explique.
    if (maraudes.length === 0) return "";
    const n = sansPassage.length;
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
  if (s === "bientot") return <span className="rounded-full bg-or-clair px-[9px] py-0.5 text-[12.5px] font-bold text-or-sombre">Bientôt</span>;
  return null;
}

export default async function Accueil() {
  const { actions } = await getActionsCoeur();
  // Sur l'accueil, les maraudes seulement : les lieux d'accueil se trouvent par « Orienter ».
  const programme = programmeDuJour(actions.filter((a) => genreAction(a) === "maraude"));
  const alerteCoordination = await lieuxSansPassage();
  const instant = instantParis();
  const nbMaraudes = actions.filter((a) => genreAction(a) === "maraude" && aLieuLe(a, instant.jour, instant.mois)).length;

  return (
    <>
      {/* ── Le premier écran ────────────────────────────────────────────
          Choix de Carlito (11 décembre 2026, disposition B) : un accueil sobre, sans titres de groupe.
          Trois bandes empilées : Signaler (seul bouton plein), Orienter, Se coordonner ; le Programme
          en lien discret dessous, sans nombre de maraudes. Puis les numéros d'urgence. */}
      <section className="premier-ecran flex flex-col border-b border-[#E4E6EB] bg-white text-nuit">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-[clamp(8px,1.6svh,16px)] px-3 pb-2 pt-3 sm:max-w-2xl sm:px-6 lg:py-6">
          <h1 className="sr-only">{NOM_APPLI}</h1>
          {(() => {
            const [g1, g2] = GROUPES(nbMaraudes, alerteCoordination);
            const tuiles = [g1.liens[0], g1.liens[1], g2.liens[0]];
            const prog = g2.liens[1];
            return (
              <>
                <div className="flex flex-1 flex-col gap-2.5 sm:gap-3">
                  {tuiles.map(({ href, Icone, titre, sous, plein, info }) => (
                    <div key={href} className="relative flex flex-1">
                      <Link
                        href={href}
                        className={`flex w-full min-h-[clamp(88px,17svh,200px)] items-center gap-5 rounded-[22px] px-5 text-left sm:px-8 ${plein ? "bg-nuit text-white" : "ring-1 ring-[#DADDE3]"}`}
                      >
                        <Icone className={`h-11 w-11 flex-shrink-0 sm:h-14 sm:w-14 ${plein ? "text-or" : "text-nuit"}`} strokeWidth={2} aria-hidden />
                        <span className="flex flex-col pr-8">
                          <span className="text-[21px] font-bold leading-tight sm:text-[26px]">{titre}</span>
                          {sous && <span className={`mt-1 text-[14.5px] ${plein ? "text-white/70" : "text-[#6B7280]"}`}>{sous}</span>}
                        </span>
                      </Link>
                      {info && <InfoSignaler />}
                    </div>
                  ))}
                </div>
                <Link
                  href={prog.href}
                  className="mx-auto flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-[15px] text-nuit hover:bg-[#F6F7F9]"
                >
                  <CalendarDays className="h-4 w-4 flex-shrink-0" aria-hidden />
                  <span className="font-bold underline decoration-[#C9CDD6] underline-offset-4">Programme des maraudes</span>
                </Link>
              </>
            );
          })()}
          {/* Les numéros d’urgence, sans titre au-dessus : chaque bouton se comprend seul (demande de Carlito, 11 décembre 2026). */}
          <section aria-labelledby="titre-urgence">
            <h2 id="titre-urgence" className="sr-only">
              Urgence, maintenant
            </h2>
            <ul className="flex flex-col overflow-hidden rounded-[16px] ring-1 ring-[#E4E6EB]">
              {NUMEROS.map((u) => (
                <li key={u.n} className="border-b border-[#E4E6EB] last:border-b-0">
                  <a
                    href={`tel:${u.n}`}
                    aria-label={`Appeler le ${u.n} : ${u.t}, ${u.s}`}
                    className="flex items-center gap-3 px-3 py-1.5 transition-colors hover:bg-[#F6F7F9]"
                  >
                    <span
                      className={`flex h-10 w-[76px] flex-shrink-0 items-center justify-center gap-1.5 rounded-lg font-display text-[17px] font-extrabold text-white ${u.fond}`}
                    >
                      <Phone className="h-4 w-4" strokeWidth={2.5} aria-hidden />
                      {u.n}
                    </span>
                    <span className="flex flex-col leading-tight">
                      <span className="text-[15px] font-bold text-nuit">{u.t}</span>
                      <span className="text-[13.5px] text-[#4B5263]">{u.s}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>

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
          Ici, personne n’est de passage&nbsp;:
          <br />
          chacun est attendu.
        </p>
      </section>
    </>
  );
}
