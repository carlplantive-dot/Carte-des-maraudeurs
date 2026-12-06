"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, HandHeart, X } from "lucide-react";
import {
  Champ,
  MessageErreur,
  PotDeMiel,
  ZoneTexte,
} from "@/components/formulaires/Champs";
import { DISPONIBILITES, ENVIES, RYTHMES } from "@/data/engagement";
import { requete } from "@/lib/client/requete";
import { BOUTON_COEUR, BOUTON_CONTOUR, ETIQUETTE, puce } from "@/lib/styles";
import {
  DisponibiliteEngagement,
  EnvieEngagement,
  RythmeEngagement,
} from "@/types/communaute";

export interface ActionAEngager {
  id: number;
  nom: string;
  association: string;
  benevole_url?: string;
}

interface Props {
  /** L'action depuis laquelle on s'engage ; sans action, l'équipe recontacte la personne. */
  action?: ActionAEngager;
  libelle?: string;
  className?: string;
  icone?: boolean;
}

function basculer<T>(liste: T[], v: T): T[] {
  return liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v];
}

/**
 * Bouton « S’engager » : ouvre un petit questionnaire avant d’orienter la
 * personne vers l’association (ou vers l’équipe Veille Paris Centre).
 */
export default function BoutonEngager({
  action,
  libelle = "S’engager",
  className = BOUTON_COEUR,
  icone = true,
}: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const [envies, setEnvies] = useState<EnvieEngagement[]>([]);
  const [disponibilites, setDisponibilites] = useState<
    DisponibiliteEngagement[]
  >([]);
  const [rythme, setRythme] = useState<RythmeEngagement | null>(null);
  const [dejaBenevole, setDejaBenevole] = useState<boolean | null>(null);
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [message, setMessage] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [termine, setTermine] = useState(false);

  useEffect(() => {
    const d = dialogue.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (envies.length === 0)
      return setErreur("Dites-nous ce qui vous donne envie de vous engager.");
    if (disponibilites.length === 0)
      return setErreur("Indiquez au moins une disponibilité.");
    if (!rythme) return setErreur("Choisissez un rythme.");
    if (prenom.trim().length < 2) return setErreur("Indiquez votre prénom.");
    setEnvoi(true);
    const r = await requete("/api/engagements", {
      corps: {
        envies,
        disponibilites,
        rythme,
        dejaBenevole: dejaBenevole === true,
        prenom,
        email,
        telephone,
        message,
        site,
        actionId: action?.id,
      },
    });
    setEnvoi(false);
    if (!r.ok && r.statut !== 429)
      return setErreur(r.erreur ?? "L’envoi a échoué, réessayez.");
    setTermine(true);
  };

  const lienAssociation = action?.benevole_url && (
    <a
      href={action.benevole_url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${BOUTON_COEUR} w-full sm:w-auto`}
    >
      Continuer vers {action.association}
      <ArrowRight className="h-4 w-4" aria-hidden />
    </a>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={className}
      >
        {icone && <HandHeart className="h-4 w-4" aria-hidden />}
        {libelle}
      </button>

      <dialog
        ref={dialogue}
        onClose={() => setOuvert(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOuvert(false);
        }}
        aria-labelledby="titre-engagement"
        className="m-auto max-h-[92dvh] w-[min(36rem,calc(100%_-_1.5rem))] overflow-y-auto rounded-[1.75rem] border border-sable bg-creme p-0 text-encre shadow-2xl backdrop:bg-encre/50 backdrop:backdrop-blur-[2px]"
      >
        {ouvert && (
          <div className="relative p-5 sm:p-7">
            <button
              type="button"
              onClick={() => setOuvert(false)}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-encre-douce hover:bg-creme-fonce"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>

            {termine ? (
              <div className="flex flex-col items-start gap-4 pr-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-or-fonce">
                  Merci !
                </p>
                <h2
                  id="titre-engagement"
                  className="font-display text-3xl font-semibold leading-tight"
                >
                  {prenom.trim() ? `Merci ${prenom.trim()}, ` : ""}votre élan
                  compte.
                </h2>
                {action?.benevole_url ? (
                  <p className="text-encre-douce">
                    Dernière étape : proposez-vous directement à{" "}
                    <strong className="text-encre">{action.association}</strong>
                    , qui organise « {action.nom} ». Vos réponses sont aussi
                    transmises à l’équipe Veille Paris Centre.
                  </p>
                ) : (
                  <p className="text-encre-douce">
                    L’équipe Veille Paris Centre a bien reçu vos réponses
                    {email || telephone
                      ? " et vous recontactera pour vous orienter vers l’action qui vous correspond"
                      : ""}
                    .
                  </p>
                )}
                <div className="flex w-full flex-col gap-2 sm:flex-row">
                  {lienAssociation}
                  <button
                    type="button"
                    onClick={() => setOuvert(false)}
                    className={BOUTON_CONTOUR}
                  >
                    Fermer
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={envoyer} className="relative flex flex-col gap-5">
                <PotDeMiel valeur={site} onValeur={setSite} />
                <div className="pr-8">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-coeur">
                    S’engager
                  </p>
                  <h2
                    id="titre-engagement"
                    className="mt-1 font-display text-2xl font-semibold leading-tight sm:text-3xl"
                  >
                    Quelques questions pour bien vous orienter
                  </h2>
                  {action && (
                    <p className="mt-1.5 text-sm text-encre-douce">
                      Pour « {action.nom} » · {action.association}
                    </p>
                  )}
                </div>

                <fieldset>
                  <legend className={ETIQUETTE}>
                    1. Qu’est-ce qui vous donne envie ?
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(ENVIES) as EnvieEngagement[]).map((x) => (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={envies.includes(x)}
                        onClick={() => setEnvies((l) => basculer(l, x))}
                        className={`${puce(envies.includes(x))} px-3 py-1.5 text-[13px]`}
                      >
                        {ENVIES[x]}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={ETIQUETTE}>
                    2. Quand êtes-vous disponible ?
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      Object.keys(DISPONIBILITES) as DisponibiliteEngagement[]
                    ).map((x) => (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={disponibilites.includes(x)}
                        onClick={() => setDisponibilites((l) => basculer(l, x))}
                        className={`${puce(disponibilites.includes(x))} px-3 py-1.5 text-[13px]`}
                      >
                        {DISPONIBILITES[x]}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={ETIQUETTE}>3. À quel rythme ?</legend>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup">
                    {(Object.keys(RYTHMES) as RythmeEngagement[]).map((x) => (
                      <button
                        key={x}
                        type="button"
                        role="radio"
                        aria-checked={rythme === x}
                        onClick={() => setRythme(x)}
                        className={`${puce(rythme === x)} px-3 py-1.5 text-[13px]`}
                      >
                        {RYTHMES[x]}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={ETIQUETTE}>
                    4. Avez-vous déjà été bénévole ?
                  </legend>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup">
                    {[
                      { v: false, l: "Ce serait la première fois" },
                      { v: true, l: "Oui, j’ai déjà été bénévole" },
                    ].map(({ v, l }) => (
                      <button
                        key={l}
                        type="button"
                        role="radio"
                        aria-checked={dejaBenevole === v}
                        onClick={() => setDejaBenevole(v)}
                        className={`${puce(dejaBenevole === v)} px-3 py-1.5 text-[13px]`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Champ
                    etiquette="Votre prénom"
                    valeur={prenom}
                    onValeur={setPrenom}
                    autoComplete="given-name"
                    maxLength={40}
                    className="sm:col-span-2"
                  />
                  <Champ
                    etiquette="E-mail"
                    facultatif
                    type="email"
                    valeur={email}
                    onValeur={setEmail}
                    autoComplete="email"
                    maxLength={120}
                  />
                  <Champ
                    etiquette="Téléphone"
                    facultatif
                    type="tel"
                    valeur={telephone}
                    onValeur={setTelephone}
                    autoComplete="tel"
                    maxLength={30}
                  />
                </div>
                <ZoneTexte
                  etiquette="Un mot pour l’équipe"
                  facultatif
                  valeur={message}
                  onValeur={setMessage}
                  max={600}
                  rows={2}
                />
                <p className="-mt-2 text-xs leading-relaxed text-encre-pale">
                  Vos réponses ne sont pas publiées : seule l’équipe Cœur de
                  Paris les lit, pour vous orienter.
                </p>

                <MessageErreur>{erreur}</MessageErreur>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    disabled={envoi}
                    className={BOUTON_COEUR}
                  >
                    {envoi
                      ? "Envoi…"
                      : action?.benevole_url
                        ? "Envoyer et continuer"
                        : "Envoyer"}
                  </button>
                  {action?.benevole_url && (
                    <a
                      href={action.benevole_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-center text-sm font-semibold text-encre-douce underline-offset-2 hover:text-encre hover:underline sm:ml-auto"
                    >
                      Passer, aller directement sur le site
                    </a>
                  )}
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
