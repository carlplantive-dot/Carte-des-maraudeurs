import type { Metadata } from "next";
import Link from "next/link";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import SourceFiche from "@/components/ui/SourceFiche";
import { notFound } from "next/navigation";
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Church,
  Clock,
  ExternalLink,
  Globe,
  Languages,
  Map,
  MapPin,
  MessagesSquare,
  Navigation,
  Phone,
} from "lucide-react";
import CarteAction, { PastilleCategorie } from "@/components/ui/CarteAction";
import { BadgeBientot, BadgeEnCours, BadgeSaison } from "@/components/ui/Badges";
import MoyensContact from "@/components/ui/MoyensContact";
import { AlerteLieu, HorairesSemaine, InfosPratiques, PastillesAides, ServicesLieu } from "@/components/ui/DetailsLieu";
import { CATEGORIES, getCategorie } from "@/lib/categories";
import { descriptionPropre, domaine, lienItineraire } from "@/lib/contact";
import { capitale } from "@/lib/format";
import { lienCarteOrganisme } from "@/lib/organismes";
import { getAction, getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { BOUTON_CONTOUR, BOUTON_COEUR, CARTE } from "@/lib/styles";
import { commenceBientot, instantParis, isEnCours, JOURS, libellePeriode, plageHoraire, resumeJours } from "@/lib/time";
import { estLieuVariable } from "@/lib/zone";

export const revalidate = 300;

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const action = await getAction(Number(id));
  if (!action) return { title: "Action introuvable" };
  return {
    title: action.nom,
    description: `${action.association} — ${resumeJours(action.jours)}, ${plageHoraire(action)}. ${action.adresse}.`,
  };
}

export default async function PageAction({ params }: Params) {
  const { id } = await params;
  const action = await getAction(Number(id));
  if (!action) notFound();

  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  const enCours = isEnCours(action, instant);
  const bientot = !enCours && commenceBientot(action, instant);
  const periode = libellePeriode(action);
  const cat = CATEGORIES[getCategorie(action)];
  const description = descriptionPropre(action.description);
  const variable = estLieuVariable(action);
  const autres = actions.filter((a) => a.association === action.association && a.id !== action.id).slice(0, 4);
  const paroisse = paroissesAvecActions(actions).find((p) => p.actionsLiees.some((a) => a.id === action.id));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/carte" className="inline-flex items-center gap-1.5 text-sm font-semibold text-encre-douce hover:text-coeur">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        La carte des initiatives
      </Link>

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
        <PastilleCategorie action={action} className="h-16 w-16 rounded-2xl" />
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.12em]" style={{ color: action.lieu_cle ? "#2F6F66" : cat.color }}>
            {action.lieu_cle ? "Lieu d’accueil clé du quartier" : cat.label}
          </p>
          <h1 className="mt-1 text-balance font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{action.nom}</h1>
          <p className="mt-2 text-lg text-encre-douce">{action.association}</p>
          {(enCours || bientot || periode) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {enCours && <BadgeEnCours />}
              {bientot && <BadgeBientot libelle="Commence bientôt" />}
              {periode && <BadgeSaison libelle={capitale(periode)} />}
            </div>
          )}
        </div>
      </header>

      <AlerteLieu action={action} className="mt-6 text-base" />
      <PastillesAides action={action} className="mt-5" />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <section className={`${CARTE} p-6`} aria-labelledby="titre-quand">
            <h2 id="titre-quand" className="flex items-center gap-2 font-display text-xl font-semibold">
              <Clock className="h-5 w-5 text-or-fonce" aria-hidden />
              Quand ?
            </h2>
            {action.plages ? (
              <p className="mt-3 text-lg font-semibold">{action.horaire}</p>
            ) : (
              <>
                <p className="mt-3 text-lg font-semibold">
                  {resumeJours(action.jours)} · {plageHoraire(action)}
                </p>
                {action.horaire && action.horaire !== plageHoraire(action) && <p className="mt-1 text-encre-douce">{action.horaire}</p>}
              </>
            )}
            {action.plages ? (
              <div className="mt-4">
                <HorairesSemaine action={action} instant={instant} />
              </div>
            ) : (
              <ul className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Jours de la semaine">
                {JOURS.map((j) => {
                  const actif = action.jours.includes(j);
                  return (
                    <li
                      key={j}
                      className={`rounded-xl py-2 text-center text-xs font-bold ${
                        actif ? "bg-encre text-white" : "bg-creme-fonce text-encre-pale"
                      } ${instant.jour === j ? "ring-2 ring-or ring-offset-2 ring-offset-papier" : ""}`}
                      aria-label={`${j} : ${actif ? "oui" : "non"}`}
                    >
                      {j.slice(0, 3)}
                    </li>
                  );
                })}
              </ul>
            )}
            {periode && <p className="mt-3 text-sm text-encre-douce">Action saisonnière, {periode}.</p>}
          </section>

          {action.services?.length ? (
            <section className={`${CARTE} p-6`} aria-labelledby="titre-services">
              <h2 id="titre-services" className="font-display text-xl font-semibold">
                Ce que l’on trouve sur place
              </h2>
              <div className="mt-4">
                <ServicesLieu action={action} />
              </div>
            </section>
          ) : null}

          {description && (
            <section className={`${CARTE} p-6`} aria-labelledby="titre-description">
              <h2 id="titre-description" className="font-display text-xl font-semibold">
                En quelques mots
              </h2>
              <p className="mt-3 leading-relaxed text-encre-douce">{description}</p>
              {(action.types_aide?.length || action.pmr || action.langues?.length) && (
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  {action.types_aide?.map((t) => (
                    <span key={t} className="rounded-full bg-creme-fonce px-3 py-1 font-semibold text-encre-douce">
                      {t}
                    </span>
                  ))}
                  {action.pmr && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F0F8] px-3 py-1 font-semibold text-[#2F6E9E]">
                      <Accessibility className="h-3.5 w-3.5" aria-hidden />
                      Accessible PMR
                    </span>
                  )}
                  {action.langues?.length ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-creme-fonce px-3 py-1 font-semibold text-encre-douce">
                      <Languages className="h-3.5 w-3.5" aria-hidden />
                      {action.langues.join(", ")}
                    </span>
                  ) : null}
                </div>
              )}
            </section>
          )}

          {autres.length > 0 && (
            <section aria-labelledby="titre-autres">
              <h2 id="titre-autres" className="font-display text-xl font-semibold">
                Autres actions de {action.association}
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {autres.map((a) => (
                  <li key={a.id}>
                    <CarteAction action={a} />
                  </li>
                ))}
              </ul>
              <Link
                href={lienCarteOrganisme(action.association)}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-coeur hover:underline"
              >
                Toutes les actions de {action.association} sur la carte
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${CARTE} p-6`} aria-labelledby="titre-ou">
            <h2 id="titre-ou" className="flex items-center gap-2 font-display text-xl font-semibold">
              <MapPin className="h-5 w-5 text-or-fonce" aria-hidden />
              Où ?
            </h2>
            <p className="mt-3 font-semibold">{action.adresse}</p>
            {action.secteur && <p className="mt-1 text-sm text-encre-douce">{action.secteur}</p>}
            {(action.public || action.acces || action.transports) && (
              <div className="mt-4">
                <InfosPratiques action={action} />
              </div>
            )}
            {!variable && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/carte?action=${action.id}`} className={`${BOUTON_CONTOUR} px-4 py-2 text-sm`}>
                  <Map className="h-4 w-4" aria-hidden />
                  Sur la carte
                </Link>
                <a href={lienItineraire(action.lat, action.lng)} target="_blank" rel="noopener noreferrer" className={`${BOUTON_CONTOUR} px-4 py-2 text-sm`}>
                  <Navigation className="h-4 w-4" aria-hidden />
                  Itinéraire
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </div>
            )}
          </section>

          <section className={`${CARTE} p-6`} aria-labelledby="titre-contact">
            <h2 id="titre-contact" className="flex items-center gap-2 font-display text-xl font-semibold">
              <Phone className="h-5 w-5 text-or-fonce" aria-hidden />
              Contact
            </h2>
            <MoyensContact contact={action.contact} className="mt-3" />
            {!action.contact && action.source_url && (
              <p className="mt-3 text-sm text-encre-douce">
                Téléphone et e-mail : à retrouver sur{" "}
                <a href={action.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-encre underline-offset-2 hover:underline">
                  {action.source ?? "source"}
                </a>
                , ou sur place.
              </p>
            )}
            {!action.contact && !action.source_url && <p className="mt-3 text-sm text-encre-douce">Pas de contact renseigné.</p>}
            {action.site_web && (
              <a
                href={action.site_web}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-encre-douce hover:text-coeur"
              >
                <Globe className="h-4 w-4" aria-hidden />
                {domaine(action.site_web)}
              </a>
            )}
            {action.benevole_url && (
              <BoutonEngager
                action={{ id: action.id, nom: action.nom, association: action.association, benevole_url: action.benevole_url }}
                libelle="Devenir bénévole"
                className={`${BOUTON_COEUR} mt-5 w-full`}
              />
            )}
          </section>

          {paroisse && (
            <Link href={`/paroisses#${paroisse.id}`} className={`${CARTE} group flex items-center gap-3 p-5 hover:border-or/70`}>
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ECEAF7] text-[#4E4592]">
                <Church className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold uppercase tracking-[0.12em] text-[#4E4592]">Paroisse</span>
                <span className="block font-semibold group-hover:text-coeur">{paroisse.nom}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-encre-pale" aria-hidden />
            </Link>
          )}

          <SourceFiche action={action} className="px-1" />

          <Link
            href="/echanges"
            className="flex items-start gap-3 rounded-3xl bg-or-pale p-5 text-sm leading-relaxed text-or-fonce ring-1 ring-or/40 hover:bg-or-clair/60"
          >
            <MessagesSquare className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
            <span>
              <strong className="block text-encre">Une information a changé ?</strong>
              Prévenez les acteurs du quartier dans le canal d’échanges.
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
