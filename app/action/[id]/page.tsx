import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Church, Clock, DoorOpen, Globe, MapPin, Navigation, Phone, Snowflake } from "lucide-react";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import BoutonPartager from "@/components/fiches/BoutonPartager";
import ServicesSurPlace from "@/components/fiches/ServicesSurPlace";
import SignalerErreur from "@/components/fiches/SignalerErreur";
import Icone from "@/components/Icone";
import MoyensContact from "@/components/ui/MoyensContact";
import SourceFiche from "@/components/ui/SourceFiche";
import { AlerteLieu, HorairesSemaine, InfosPratiques, JoursSemaine, PastilleEtat, PourQui, TuilesAides } from "@/components/ui/DetailsLieu";
import { CATEGORIES, getCategorie } from "@/lib/categories";
import { descriptionPropre, domaine, lienItineraire } from "@/lib/contact";
import { capitale } from "@/lib/format";
import { getAction, getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { BOUTON_COEUR } from "@/lib/styles";
import { etatOuverture, instantParis, libellePeriode, plageHoraire, resumeJours } from "@/lib/time";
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

const TITRE_SECTION = "flex items-center gap-2 font-display text-[22px] font-bold tracking-[-0.01em] text-encre";
const CADRE = "rounded-[20px] border border-sable bg-papier";

/** « 5 rue de Lobau, 75004 Paris (à l'arrière de l'Hôtel de Ville) » : la précision en plus doux. */
function Adresse({ adresse }: { adresse: string }) {
  const i = adresse.indexOf(" (");
  if (i === -1) return <>{adresse}</>;
  return (
    <>
      {adresse.slice(0, i)} <span className="font-semibold text-encre-douce">{adresse.slice(i + 1)}</span>
    </>
  );
}

export default async function PageAction({ params }: Params) {
  const { id } = await params;
  const action = await getAction(Number(id));
  if (!action) notFound();

  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  const etat = etatOuverture(action, instant);
  const periode = libellePeriode(action);
  const cat = CATEGORIES[getCategorie(action)];
  const description = descriptionPropre(action.description);
  const variable = estLieuVariable(action);
  const paroisse = paroissesAvecActions(actions).find((p) => p.actionsLiees.some((a) => a.id === action.id));

  return (
    <article className="mx-auto w-full max-w-5xl pb-10 sm:pb-14">
      <div className="flex items-center justify-between pl-1.5 pr-2 pt-2 sm:px-4 sm:pt-6">
        <Link
          href="/carte"
          className="inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-[15px] font-semibold text-encre-douce transition-colors hover:text-coeur"
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
          La carte des initiatives
        </Link>
        <BoutonPartager titre={action.nom} />
      </div>

      <div className="grid grid-cols-1 gap-x-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <header className="flex flex-col gap-3 pt-2 lg:col-span-2 lg:pt-4">
          <p
            className="flex items-center gap-[7px] text-xs font-bold uppercase tracking-[0.12em] sm:text-[13px]"
            style={{ color: action.lieu_cle ? "#2C5A3B" : cat.color }}
          >
            {action.lieu_cle ? <DoorOpen className="h-4 w-4" aria-hidden /> : <Icone nom={cat.icone} className="h-4 w-4" />}
            {action.lieu_cle ? "Lieu d’accueil clé du quartier" : cat.label}
          </p>
          <h1 className="text-balance font-display text-[29px] font-extrabold leading-[1.08] tracking-[-0.02em] text-encre sm:text-[40px]">
            {action.nom}
          </h1>
          <p className="-mt-1 text-base text-encre-douce sm:text-lg">{action.association}</p>
          {(etat || periode) && (
            <p className="flex flex-wrap items-center gap-2">
              {etat && <PastilleEtat etat={etat} />}
              {periode && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF1F8] px-3 py-1.5 text-[15px] font-bold leading-tight text-[#2F6E9E]">
                  <Snowflake className="h-4 w-4" aria-hidden />
                  {capitale(periode)}
                </span>
              )}
            </p>
          )}
          <AlerteLieu action={action} className="lg:max-w-3xl" />
          <TuilesAides action={action} className="mb-0.5 mt-1 sm:max-w-md" />
          {(!variable || action.site_web) && (
            <div className="mt-1 flex gap-2 sm:gap-3">
              {!variable && (
                <a
                  href={lienItineraire(action.lat, action.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 flex-1 items-center justify-center gap-[7px] rounded-full bg-or px-6 text-[15px] font-bold text-encre transition-colors hover:bg-or-vif sm:flex-none"
                >
                  <Navigation className="h-[18px] w-[18px]" aria-hidden />
                  Itinéraire
                </a>
              )}
              {action.site_web && (
                <a
                  href={action.site_web}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 flex-1 items-center justify-center gap-[7px] rounded-full border border-sable-fonce bg-papier px-6 text-[15px] font-bold text-encre transition-colors hover:border-or hover:bg-or-pale sm:flex-none"
                >
                  <Globe className="h-[18px] w-[18px]" aria-hidden />
                  Site
                </a>
              )}
            </div>
          )}
        </header>

        <div className="flex min-w-0 flex-col">
          <PourQui action={action} className="mt-4" />

          <section className="pt-7" aria-labelledby="titre-quand">
            <h2 id="titre-quand" className={`${TITRE_SECTION} mb-3`}>
              <Clock className="h-5 w-5 text-or-fonce" aria-hidden />
              Quand ?
            </h2>
            {action.plages ? (
              <HorairesSemaine action={action} instant={instant} />
            ) : (
              <div className={`${CADRE} flex flex-col gap-3 p-4`}>
                <p className="text-[17px] font-bold leading-snug text-encre">
                  {resumeJours(action.jours)} · {plageHoraire(action)}
                </p>
                {action.horaire && action.horaire !== plageHoraire(action) && (
                  <p className="-mt-2 text-[15px] leading-snug text-encre-douce">{action.horaire}</p>
                )}
                <JoursSemaine action={action} instant={instant} />
              </div>
            )}
            {periode && <p className="mt-3 text-sm text-encre-douce">Action saisonnière, {periode}.</p>}
          </section>

          {action.services?.length ? (
            <section className="pt-8" aria-labelledby="titre-services">
              <h2 id="titre-services" className={`${TITRE_SECTION} mb-3`}>
                <DoorOpen className="h-5 w-5 text-or-fonce" aria-hidden />
                Sur place
              </h2>
              <ServicesSurPlace services={action.services} />
            </section>
          ) : null}

          {description && (
            <section className="pt-8" aria-labelledby="titre-description">
              <h2 id="titre-description" className={`${TITRE_SECTION} mb-2.5`}>
                En quelques mots
              </h2>
              <p className="text-base leading-[1.6] text-encre-moyenne">{description}</p>
            </section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col">
          <section className="pt-8 lg:pt-4" aria-labelledby="titre-ou">
            <h2 id="titre-ou" className={`${TITRE_SECTION} mb-3`}>
              <MapPin className="h-5 w-5 text-or-fonce" aria-hidden />
              Où ?
            </h2>
            <div className={`${CADRE} flex flex-col gap-4 p-4`}>
              <div>
                <p className="text-[17px] font-bold leading-[1.35] text-encre">
                  <Adresse adresse={action.adresse} />
                </p>
                {action.secteur && <p className="mt-1 text-[14.5px] text-encre-douce">{action.secteur}</p>}
              </div>
              <InfosPratiques action={action} />
            </div>
          </section>

          <section className="pt-8" aria-labelledby="titre-contact">
            <h2 id="titre-contact" className={`${TITRE_SECTION} mb-3`}>
              <Phone className="h-5 w-5 text-or-fonce" aria-hidden />
              Contact
            </h2>
            <div className={`${CADRE} flex flex-col gap-3 p-4`}>
              <MoyensContact contact={action.contact} />
              {!action.contact && action.source_url && (
                <p className="text-[15px] leading-normal text-encre-moyenne">
                  Téléphone et e-mail : à retrouver sur{" "}
                  <a
                    href={action.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-encre underline underline-offset-2 hover:text-coeur"
                  >
                    {domaine(action.source_url)}
                  </a>
                  , ou sur place.
                </p>
              )}
              {!action.contact && !action.source_url && <p className="text-[15px] text-encre-douce">Pas de contact renseigné.</p>}
              {action.site_web && (
                <a
                  href={action.site_web}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 self-start text-[15px] font-bold text-encre hover:text-coeur"
                >
                  <Globe className="h-[17px] w-[17px] text-encre-douce" aria-hidden />
                  {domaine(action.site_web)}
                </a>
              )}
              {action.benevole_url && (
                <BoutonEngager
                  action={{ id: action.id, nom: action.nom, association: action.association, benevole_url: action.benevole_url }}
                  libelle="Devenir bénévole"
                  className={`${BOUTON_COEUR} mt-1 w-full`}
                />
              )}
            </div>
          </section>

          {paroisse && (
            <Link
              href={`/carte?paroisse=${paroisse.id}`}
              className={`${CADRE} group mt-4 flex items-center gap-3 p-4 transition-colors hover:border-paroisse/40`}
            >
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-paroisse-pale text-paroisse">
                <Church className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold uppercase tracking-[0.12em] text-paroisse">Paroisse</span>
                <span className="block font-bold text-encre group-hover:text-coeur">{paroisse.nom}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-encre-pale" aria-hidden />
            </Link>
          )}

          <div className="flex flex-col gap-3.5 pt-8">
            <SignalerErreur actionId={action.id} className="self-start" />
            <SourceFiche action={action} />
          </div>
        </aside>
      </div>
    </article>
  );
}
