"use client";

import Link from "next/link";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import { ArrowLeft, ArrowRight, Clock, ExternalLink, Globe, HandHeart, Mail, MapPin, Navigation, Phone, Users, X } from "lucide-react";
import Icone from "@/components/Icone";
import MoyensContact from "@/components/ui/MoyensContact";
import SourceFiche, { SourceInfo } from "@/components/ui/SourceFiche";
import SignalerErreur from "@/components/fiches/SignalerErreur";
import { BadgeBientot, BadgeEnCours, BadgeExemple, BadgeSaison } from "@/components/ui/Badges";
import { estAction, Lieu } from "@/components/carte/lieux";
import { AlerteLieu, HorairesSemaine, InfosPratiques, PastillesAides, ServicesLieu } from "@/components/ui/DetailsLieu";
import { STATUTS_BESOIN, TYPES_BESOIN } from "@/data/besoins";
import { OFFRES_COMMERCE } from "@/data/commerces";
import { SOURCE_PAROISSES } from "@/data/paroisses";
import { CATEGORIES } from "@/lib/categories";
import { descriptionPropre, domaine, formatTelephone, lienItineraire } from "@/lib/contact";
import { capitale, ilYA } from "@/lib/format";
import { commenceBientot, instantParis, isEnCours, libellePeriode, plageHoraire, resumeJours } from "@/lib/time";
import { BOUTON_PETIT } from "@/lib/styles";
import { Maraude } from "@/types/maraude";

interface Props {
  lieu: Lieu;
  maintenant: number;
  distance?: string;
  onFermer: () => void;
  /** Libellé du bouton de fermeture (« Retour à la liste » sur grand écran). */
  retour?: boolean;
  actionsParId: Map<number, Maraude>;
  onSelection: (cle: string) => void;
}

function Ligne({ icone: IconeLigne, children }: { icone: typeof Clock; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 text-[15px] leading-snug text-encre">
      <IconeLigne className="mt-0.5 h-4 w-4 flex-shrink-0 text-or-fonce" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export default function FicheLieu({ lieu, maintenant, distance, onFermer, retour, actionsParId, onSelection }: Props) {
  const instant = instantParis(new Date(maintenant));
  const aCoordonnees = lieu.lat !== undefined && lieu.lng !== undefined;

  return (
    <article className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span
          className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl"
          style={{ background: lieu.fond, color: lieu.couleur }}
        >
          <Icone nom={lieu.icone} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: lieu.couleur }}>
            {estAction(lieu)
              ? lieu.type === "maraude"
                ? "Maraude"
                : `Lieu d’accueil${lieu.cle_quartier ? " · lieu clé" : ` · ${CATEGORIES[lieu.categorie].label}`}`
              : lieu.type === "paroisse"
                ? "Paroisse"
                : lieu.type === "commerce"
                  ? "Commerce solidaire"
                  : "Besoin signalé"}
          </p>
          <h2 className="mt-0.5 font-display text-xl font-semibold leading-tight text-encre">{lieu.titre}</h2>
          <p className="mt-0.5 text-sm text-encre-douce">
            {lieu.sousTitre}
            {distance && <span className="text-encre-pale"> · {distance}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onFermer}
          className="-mr-1 -mt-1 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-encre-douce hover:bg-creme-fonce hover:text-encre"
          aria-label={retour ? "Retour à la liste" : "Fermer la fiche"}
        >
          {retour ? <ArrowLeft className="h-5 w-5" aria-hidden /> : <X className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      {estAction(lieu) && <ContenuAction action={lieu.action} instantStatut={instant} />}

      {lieu.type === "paroisse" && (
        <div className="flex flex-col gap-3">
          <p className="leading-relaxed text-encre-douce">{lieu.paroisse.presentation}</p>
          <Ligne icone={MapPin}>{lieu.paroisse.adresse}</Ligne>
          {lieu.paroisse.telephone && (
            <Ligne icone={Phone}>
              <a href={`tel:${lieu.paroisse.telephone.replace(/\s/g, "")}`} className="font-semibold hover:text-coeur">
                {formatTelephone(lieu.paroisse.telephone)}
              </a>
            </Ligne>
          )}
          {lieu.paroisse.email && (
            <Ligne icone={Mail}>
              <a href={`mailto:${lieu.paroisse.email}`} className="break-all font-semibold hover:text-coeur">
                {lieu.paroisse.email}
              </a>
            </Ligne>
          )}
          {lieu.paroisse.site_web && (
            <Ligne icone={Globe}>
              <a href={lieu.paroisse.site_web} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-coeur">
                {domaine(lieu.paroisse.site_web)}
              </a>
            </Ligne>
          )}
          {lieu.paroisse.actionsLiees.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-bold text-encre">Ses actions solidaires</p>
              <ul className="flex flex-col gap-1.5">
                {lieu.paroisse.actionsLiees.map((id) => {
                  const a = actionsParId.get(id);
                  if (!a) return null;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => onSelection(`action-${id}`)}
                        className="flex w-full items-center gap-2 rounded-xl bg-creme px-3 py-2 text-left text-sm hover:bg-or-pale"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-encre">{a.nom}</span>
                          <span className="block text-encre-douce">
                            {resumeJours(a.jours)} · {plageHoraire(a)}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 flex-shrink-0 text-encre-pale" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <Link href={`/paroisses#${lieu.paroisse.id}`} className={`${BOUTON_PETIT} self-start`}>
            Dialoguer avec les paroisses
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}

      {lieu.type === "commerce" && (
        <div className="flex flex-col gap-3">
          {lieu.commerce.exemple && (
            <p className="flex items-center gap-2 text-sm text-encre-pale">
              <BadgeExemple /> Fiche d’illustration
            </p>
          )}
          <ul className="flex flex-wrap gap-1.5">
            {lieu.commerce.offres.map((o) => (
              <li key={o} className="rounded-full bg-or-pale px-2.5 py-1 text-xs font-bold text-or-fonce ring-1 ring-or/40" title={OFFRES_COMMERCE[o].detail}>
                {OFFRES_COMMERCE[o].libelle}
              </li>
            ))}
          </ul>
          <p className="leading-relaxed text-encre-douce">{lieu.commerce.description}</p>
          <Ligne icone={MapPin}>{lieu.commerce.adresse}</Ligne>
          {lieu.commerce.horaires && <Ligne icone={Clock}>{lieu.commerce.horaires}</Ligne>}
          <MoyensContact contact={lieu.commerce.contact} />
          <Link href="/commerces" className={`${BOUTON_PETIT} self-start`}>
            Le carnet des commerces
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}

      {lieu.type === "besoin" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUTS_BESOIN[lieu.besoin.statut].classes}`}>
              {STATUTS_BESOIN[lieu.besoin.statut].libelle}
            </span>
            <span className="text-sm text-encre-pale">Signalé {ilYA(lieu.besoin.creeLe, maintenant)}</span>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {lieu.besoin.types.map((t) => (
              <li key={t} className="rounded-full bg-coeur-pale px-2.5 py-1 text-xs font-bold text-coeur-fonce">
                {TYPES_BESOIN[t].libelle}
              </li>
            ))}
          </ul>
          <p className="whitespace-pre-line leading-relaxed text-encre">{lieu.besoin.description}</p>
          <Ligne icone={MapPin}>{lieu.besoin.lieu}</Ligne>
          {lieu.besoin.personnes ? (
            <Ligne icone={Users}>
              {lieu.besoin.personnes} personne{lieu.besoin.personnes > 1 ? "s" : ""}
            </Ligne>
          ) : null}
          {lieu.besoin.priseEnChargePar && (
            <Ligne icone={HandHeart}>Pris en charge par {lieu.besoin.priseEnChargePar}</Ligne>
          )}
          <p className="text-xs text-encre-pale">Position approximative, à une centaine de mètres près.</p>
          <Link href={`/signaler#besoin-${lieu.besoin.id}`} className={`${BOUTON_PETIT} self-start`}>
            Je peux aider
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}

      {aCoordonnees && lieu.type !== "besoin" && (
        <a
          href={lienItineraire(lieu.lat!, lieu.lng!)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-encre-douce hover:text-coeur"
        >
          <Navigation className="h-3.5 w-3.5" aria-hidden />
          Itinéraire
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      )}

      {estAction(lieu) && <SourceFiche action={lieu.action} />}
      {lieu.type === "paroisse" && <SourceInfo {...SOURCE_PAROISSES} />}
      {lieu.type === "commerce" &&
        (lieu.commerce.exemple ? (
          <SourceInfo source="Fiche d’illustration, écrite par l’équipe" mise_en_garde="Ce commerce est un exemple : il n’existe pas." />
        ) : (
          <SourceInfo source="Inscription du commerçant, relue par l’équipe" mise_en_garde="Les offres sont déclarées par le commerçant : demandez sur place." />
        ))}
      {lieu.type === "besoin" && <SourceInfo source="Signalement d’un habitant ou d’une structure du quartier" mise_en_garde="Information donnée par un tiers, non vérifiée sur place." />}
    </article>
  );
}

function ContenuAction({ action, instantStatut }: { action: Maraude; instantStatut: ReturnType<typeof instantParis> }) {
  const enCours = isEnCours(action, instantStatut);
  const bientot = !enCours && commenceBientot(action, instantStatut);
  const periode = libellePeriode(action);
  const description = descriptionPropre(action.description);
  return (
    <div className="flex flex-col gap-3">
      {(enCours || bientot || periode) && (
        <div className="flex flex-wrap gap-2">
          {enCours && <BadgeEnCours />}
          {bientot && <BadgeBientot libelle="Commence bientôt" />}
          {periode && <BadgeSaison libelle={capitale(periode)} />}
        </div>
      )}
      <AlerteLieu action={action} />
      {action.plages ? (
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-bold text-encre">
            <Clock className="h-4 w-4 text-or-fonce" aria-hidden />
            Horaires d’ouverture
          </p>
          <HorairesSemaine action={action} instant={instantStatut} />
        </div>
      ) : (
        <Ligne icone={Clock}>
          <span className="font-semibold">{resumeJours(action.jours)}</span> · {plageHoraire(action)}
          {action.horaire && action.horaire !== plageHoraire(action) && (
            <span className="block text-sm text-encre-douce">{action.horaire}</span>
          )}
        </Ligne>
      )}
      <Ligne icone={MapPin}>{action.adresse}</Ligne>
      <PastillesAides action={action} />
      {description && <p className="text-[15px] leading-relaxed text-encre-douce">{description}</p>}
      <InfosPratiques action={action} />
      {action.services?.length ? (
        <div>
          <p className="mb-2 text-sm font-bold text-encre">Sur place</p>
          <ServicesLieu action={action} compact />
        </div>
      ) : null}
      <MoyensContact contact={action.contact} />
      {!action.contact && action.source_url && (
        <p className="text-sm text-encre-douce">
          Téléphone et e-mail : à retrouver sur{" "}
          <a href={action.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-encre underline-offset-2 hover:underline">
            {domaine(action.source_url)}
          </a>
          , ou sur place.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href={`/action/${action.id}`} className={BOUTON_PETIT}>
          Fiche complète
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
        {action.benevole_url && (
          <BoutonEngager
            action={{ id: action.id, nom: action.nom, association: action.association, benevole_url: action.benevole_url }}
            libelle="Devenir bénévole"
            className={BOUTON_PETIT}
          />
        )}
        {action.site_web && (
          <a href={action.site_web} target="_blank" rel="noopener noreferrer" className={BOUTON_PETIT}>
            <Globe className="h-3.5 w-3.5" aria-hidden />
            {domaine(action.site_web)}
          </a>
        )}
      </div>
      <SignalerErreur key={action.id} actionId={action.id} className="self-start" />
    </div>
  );
}
