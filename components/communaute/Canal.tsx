"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, Send, TriangleAlert } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import {
  ASuivreReplie,
  BandeauUrgence,
  ChoixType,
  EtiquetteType,
  type Onglet,
  OngletsCoordination,
  SuiviActions,
} from "@/components/communaute/Coordination";
import { Avatar, ChampsProfil, Profil, useProfil } from "@/components/echanges/Profil";
import { PotDeMiel } from "@/components/formulaires/Champs";
import { CANAUX, RAPPEL_CANAL, ROLES } from "@/data/canaux";
import {
  BarreGestes,
  FeuilleBesoin,
  FeuilleItineraire,
  type Identite,
  OngletSoir,
} from "@/components/communaute/CoordinationSoir";
import { aSuivre, couvertureDuSoir, TYPES_MESSAGE } from "@/data/coordination";
import { useIntervalleVisible, useMaintenant, useRequeteMedia, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { cleVu } from "@/lib/client/vu";
import { dateLongue } from "@/lib/format";
import type { RepasDuJour, Tournee } from "@/lib/echanges";
import { CanalId, EtatSuivi, Message, RoleAuteur, TypeMessage } from "@/types/communaute";

interface Props {
  canal: CanalId;
  initial: { version: number; messages: Message[] };
  /** Rôle proposé par défaut à un nouveau venu. */
  roleParDefaut?: RoleAuteur;
  /**
   * La conversation n'est montrée que sur grand écran (liste des canaux sur
   * téléphone) : pas de rafraîchissement ni de « vu » tant qu'elle est cachée.
   */
  surOrdinateurSeulement?: boolean;
  /** Coordination : les maraudes prévues ce soir dans les fiches (onglet « Ce soir »). */
  ceSoir?: Tournee[];
  /** Coordination : les repas du jour (onglet « Ce soir »). */
  repas?: RepasDuJour[];
  /** Canal Maraudes : ouvrir la zone d'écriture sur ce type (lien « Itinéraire », « Urgence »… des Échanges). */
  typeInitial?: TypeMessage;
  /** Coordination : l'onglet ouvert à l'arrivée. */
  ongletInitial?: Onglet;
}

const URL_REGEX = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"»])/g;
const AUCUN: string[] = [];

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const cleJour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ

function libelleJour(iso: string, maintenant: number | null): string {
  const jour = cleJour.format(new Date(iso));
  if (maintenant) {
    if (jour === cleJour.format(new Date(maintenant))) return "Aujourd’hui";
    if (jour === cleJour.format(new Date(maintenant - 86_400_000))) return "Hier";
  }
  const texte = formatJour.format(new Date(iso));
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

function TexteAvecLiens({ texte }: { texte: string }) {
  const morceaux = texte.split(URL_REGEX);
  return (
    <>
      {morceaux.map((m, i) =>
        i % 2 === 1 ? (
          <a key={i} href={m} target="_blank" rel="noopener noreferrer nofollow ugc" className="break-all font-semibold text-coeur underline-offset-2 hover:underline">
            {m}
          </a>
        ) : (
          <Fragment key={i}>{m}</Fragment>
        )
      )}
    </>
  );
}

/** La consigne du canal, dépliable pour lire le message d'accueil en entier. */
function Consigne({ canal }: { canal: CanalId }) {
  const [ouverte, setOuverte] = useState(false);
  const infos = CANAUX[canal];
  return (
    <div className="flex-shrink-0 px-3 pt-3 lg:px-6">
      <div className="mx-auto max-w-[760px] rounded-2xl border border-or-clair bg-or-pale text-encre">
        <button
          type="button"
          aria-expanded={ouverte}
          onClick={() => setOuverte((o) => !o)}
          className="flex w-full items-start gap-2.5 px-3.5 py-3 text-left"
        >
          <Info className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-or-fonce" aria-hidden />
          <span className={`min-w-0 flex-1 text-sm leading-[1.4] text-encre-douce lg:text-[14.5px] ${ouverte ? "" : "line-clamp-2 lg:line-clamp-none"}`}>
            <strong className="font-bold text-encre">{infos.consigne.titre}</strong> : {infos.consigne.texte} {RAPPEL_CANAL}
          </span>
          <ChevronDown className={`mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-encre-douce transition-transform ${ouverte ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {ouverte && (
          <div className="flex gap-2.5 border-t border-or-clair px-3.5 py-3 text-sm leading-relaxed">
            <LogoMarque className="h-7 w-7 flex-shrink-0" />
            <p>
              {infos.accueil}{" "}
              <Link href="/charte" className="font-bold text-coeur hover:underline">
                Lire la charte
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Une conversation de canal : la consigne, les messages, et la zone d'écriture. */
export default function Canal({ canal, initial, roleParDefaut = "benevole", surOrdinateurSeulement = false, ceSoir, repas = [], typeInitial, ongletInitial }: Props) {
  const coordination = canal === "coordination";
  const infos = CANAUX[canal];
  const [version, setVersion] = useState(initial.version);
  const [messages, setMessages] = useState(initial.messages);
  const [masques, setMasques] = useState<string[]>([]);
  const [profilStocke, setProfilStocke] = useProfil();
  // Si le stockage du navigateur est bloqué, l'identité tient le temps de la visite.
  const [profilSession, setProfilSession] = useState<Profil | null>(null);
  const profil = profilSession ?? profilStocke;
  const [mesMessages, setMesMessages] = useStockageLocal<string[]>("cdp-mes-messages", AUCUN);
  const [edition, setEdition] = useState(false);
  const [auteur, setAuteur] = useState("");
  const [role, setRole] = useState<RoleAuteur>(roleParDefaut);
  const [organisation, setOrganisation] = useState("");
  const [texte, setTexte] = useState(() => (canal === "coordination" && typeInitial ? TYPES_MESSAGE[typeInitial].modele : ""));
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [type, setType] = useState<TypeMessage | null>(coordination ? (typeInitial ?? null) : null);
  const [onglet, setOnglet] = useState<Onglet>(coordination ? (ongletInitial ?? (typeInitial ? "fil" : "soir")) : "fil");
  const [feuille, setFeuille] = useState<"besoin" | "itineraire" | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);
  const maintenant = useMaintenant();
  const fil = useRef<HTMLDivElement>(null);
  const zoneTexte = useRef<HTMLTextAreaElement>(null);
  const collerEnBas = useRef(true);
  const formulaire = useRef<HTMLFormElement>(null);

  const rafraichir = useCallback(async () => {
    const r = await requete<{ version: number; inchange?: boolean; messages?: Message[] }>(`/api/canaux/${canal}?v=${version}`);
    if (!r.ok || !r.donnees || r.donnees.inchange || !r.donnees.messages) return;
    setVersion(r.donnees.version);
    setMessages(r.donnees.messages);
  }, [canal, version]);
  const ecranLarge = useRequeteMedia("(min-width: 1024px)");
  const visible = !surOrdinateurSeulement || ecranLarge;
  // Le canal Maraudes se met à jour plus souvent : on s'y coordonne en direct.
  useIntervalleVisible(rafraichir, coordination ? 5_000 : 8_000, visible);

  // Toujours au plus récent, sauf si la personne remonte lire l'historique.
  useLayoutEffect(() => {
    const el = fil.current;
    if (el && collerEnBas.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Le dernier message vu : la liste des canaux n'affiche que les nouveaux.
  useEffect(() => {
    const dernier = messages[messages.length - 1];
    if (!dernier || !visible) return;
    try {
      localStorage.setItem(cleVu(canal), dernier.creeLe);
    } catch {
      // stockage indisponible : pas de pastilles, rien de grave
    }
  }, [canal, messages, visible]);

  // La zone d'écriture grandit avec le texte, jusqu'à cinq lignes environ.
  useLayoutEffect(() => {
    const el = zoneTexte.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [texte]);

  const identiteAffichee = !profil || edition;
  const visibles = messages.filter((m) => !masques.includes(m.id));

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const p: Profil | null = identiteAffichee
      ? { auteur: auteur.trim(), role, organisation: organisation.trim() || undefined }
      : profil;
    if (!p || p.auteur.length < 2) {
      setErreur("Indiquez votre prénom ou un pseudo.");
      return;
    }
    if (texte.trim().length < 2) {
      setErreur("Votre message est vide.");
      return;
    }
    setEnvoi(true);
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, { corps: { ...p, texte, site, type: coordination ? (type ?? undefined) : undefined } });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’envoi a échoué.");
      return;
    }
    setProfilSession(p);
    setProfilStocke(p);
    setEdition(false);
    setTexte("");
    setType(null);
    setOnglet("fil");
    collerEnBas.current = true;
    const nouveau = r.donnees?.message;
    if (nouveau) {
      setMesMessages([...mesMessages.slice(-199), nouveau.id]);
      setMessages((l) => [...l.filter((m) => m.id !== nouveau.id), nouveau]);
    }
  };

  const modifierIdentite = () => {
    if (profil) {
      setAuteur(profil.auteur);
      setRole(profil.role);
      setOrganisation(profil.organisation ?? "");
    }
    setEdition(true);
  };

  const jours = visibles.map((m) => libelleJour(m.creeLe, maintenant));

  // Canal Maraudes : choisir un type propose son modèle, à compléter.
  const choisirType = useCallback((t: TypeMessage | null) => {
    setType(t);
    setTexte((actuel) => {
      const modeles = Object.values(TYPES_MESSAGE).map((d) => d.modele);
      if (actuel.trim() && !modeles.includes(actuel)) return actuel;
      return t ? TYPES_MESSAGE[t].modele : "";
    });
    requestAnimationFrame(() => zoneTexte.current?.focus());
  }, []);

  // Depuis les Échanges (« Itinéraire », « Urgence »…) : la zone d'écriture est prête.
  useEffect(() => {
    if (coordination && typeInitial) zoneTexte.current?.focus();
  }, [coordination, typeInitial]);


  // Les feuilles « Signaler un besoin » et « Mon itinéraire » : envoi direct, prénom demandé une seule fois.
  const publierFeuille = async (corps: Record<string, unknown>, identite?: Identite): Promise<string | null> => {
    const p: Profil | null = identite
      ? { auteur: identite.auteur.trim(), role: roleParDefaut, organisation: identite.organisation?.trim() || undefined }
      : profil;
    if (!p) return "Indiquez votre prénom.";
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, { corps: { ...p, ...corps, site: "" } });
    if (!r.ok) return r.erreur ?? "L’envoi a échoué.";
    setProfilSession(p);
    setProfilStocke(p);
    const nouveau = r.donnees?.message;
    if (nouveau) {
      setMesMessages([...mesMessages.slice(-199), nouveau.id]);
      setMessages((l) => [...l.filter((m) => m.id !== nouveau.id), nouveau]);
    }
    setFeuille(null);
    setOnglet("soir");
    return null;
  };

  // « J'y vais », « Je m'en occupe », « Réglé »
  const changerEtat = async (m: Message, etat: EtatSuivi) => {
    if (!profil) {
      setErreur("Écrivez d’abord votre prénom ci-dessous, pour que les équipes sachent qui s’en occupe.");
      setEdition(true);
      setOnglet("fil");
      return;
    }
    setErreur(null);
    setEnCours(m.id);
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, { methode: "PATCH", corps: { id: m.id, etat, par: profil.auteur } });
    setEnCours(null);
    if (!r.ok || !r.donnees?.message) {
      setErreur(r.erreur ?? "La mise à jour a échoué.");
      return;
    }
    const maj = r.donnees.message;
    setMessages((l) => l.map((x) => (x.id === maj.id ? maj : x)));
  };

  const suivis = coordination ? aSuivre(visibles, maintenant ?? undefined) : [];
  // Une urgence que personne n'a encore prise : en tête de « Ce soir ». Le reste se suit dans le fil.
  const urgentes = suivis.filter((m) => m.type === "urgence" && m.suivi?.etat === "ouvert");
  const urgenceOuverte = urgentes[0];
  const autresSuivis = suivis.filter((m) => !urgentes.includes(m));
  const couverture = couvertureDuSoir(coordination ? visibles : [], maintenant ?? undefined);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-creme">
      {coordination && <OngletsCoordination onglet={onglet} onOnglet={setOnglet} nbUrgences={urgentes.length} nbSuivre={autresSuivis.length} />}
      {coordination && onglet === "soir" && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-5 pt-3.5 lg:px-6 lg:pt-5">
            <OngletSoir
              couverture={couverture}
              tournees={ceSoir ?? []}
              repas={repas}
              urgentes={urgentes}
              maintenant={maintenant}
              onItineraire={() => setFeuille("itineraire")}
              onEtat={changerEtat}
              enCours={enCours}
            />
          </div>
          <BarreGestes onBesoin={() => setFeuille("besoin")} onEcrire={() => setOnglet("fil")} />
        </>
      )}
      {feuille === "besoin" && <FeuilleBesoin besoinIdentite={!profil} onFermer={() => setFeuille(null)} onEnvoyer={publierFeuille} />}
      {feuille === "itineraire" && <FeuilleItineraire besoinIdentite={!profil} onFermer={() => setFeuille(null)} onEnvoyer={publierFeuille} />}
      {(!coordination || onglet === "fil") &&
        (urgenceOuverte ? (
          <BandeauUrgence message={urgenceOuverte} maintenant={maintenant} onVoir={() => setOnglet("soir")} />
        ) : coordination && autresSuivis.length > 0 ? (
          <ASuivreReplie messages={autresSuivis} maintenant={maintenant} onEtat={changerEtat} enCours={enCours} />
        ) : coordination ? null : (
          <Consigne canal={canal} />
        ))}

      <div
        hidden={coordination && onglet !== "fil"}
        ref={fil}
        onScroll={(e) => {
          const el = e.currentTarget;
          collerEnBas.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-3 lg:px-6"
        aria-live="polite"
        aria-label={`Messages du canal ${infos.nom}`}
      >
        <ol className="mx-auto flex min-h-full max-w-[760px] flex-col justify-end gap-2">
          {visibles.length === 0 && (
            <li className="my-auto py-8 text-center text-[15px] text-encre-douce">Aucun message pour l’instant. Lancez la conversation !</li>
          )}
          {visibles.map((m, i) => {
            const jour = jours[i];
            const separateur = i === 0 || jours[i - 1] !== jour;
            const equipe = m.role === "equipe";
            const moi = mesMessages.includes(m.id);
            const r = ROLES[m.role] ?? ROLES.riverain;
            const heure = (
              <time dateTime={m.creeLe} title={dateLongue(m.creeLe)}>
                {formatHeure.format(new Date(m.creeLe))}
              </time>
            );
            return (
              <Fragment key={m.id}>
                {separateur && (
                  <li className="flex items-center gap-3 text-[12.5px] font-bold text-encre-douce" aria-label={jour}>
                    <span className="h-px flex-1 bg-sable-fonce" aria-hidden />
                    {jour}
                    <span className="h-px flex-1 bg-sable-fonce" aria-hidden />
                  </li>
                )}
                <li className={`flex gap-2.5 lg:gap-3 ${moi ? "-mx-3 bg-or-pale px-3 py-2 lg:-mx-6 lg:px-6" : ""}`}>
                  {equipe ? (
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-papier p-1 ring-1 ring-coeur/30">
                      <LogoMarque className="h-5 w-auto" />
                    </span>
                  ) : (
                    <Avatar nom={m.auteur} role={m.role} className="h-9 w-9 text-[15px]" />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-start gap-2">
                      <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[13px] text-encre-pale">
                        <strong className="font-display text-[15px] font-bold text-encre">{m.auteur}</strong>
                        <span className="font-semibold" style={{ color: r.couleur }}>
                          {moi ? "Vous" : r.libelle}
                        </span>
                        {m.organisation && <span className="text-encre-douce">· {m.organisation}</span>}
                        <span>· {heure}</span>
                      </p>
                      {!equipe && !moi && (
                        <BoutonSignalerAbus type="message" id={m.id} canal={canal} icone onSignale={() => setMasques((l) => [...l, m.id])} />
                      )}
                    </div>
                    {m.type && (
                      <span className="mt-0.5 flex">
                        <EtiquetteType type={m.type} petite />
                      </span>
                    )}
                    <p className={`whitespace-pre-wrap break-words text-[15.5px] leading-[1.4] text-encre ${equipe ? "rounded-xl border border-coeur-bord bg-[#FFFBFA] px-3 py-2" : ""}`}>
                      <TexteAvecLiens texte={m.texte} />
                    </p>
                    {m.suivi && <SuiviActions message={m} onEtat={changerEtat} enCours={enCours === m.id} />}
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ol>
      </div>

      <form
        hidden={coordination && onglet !== "fil"}
        ref={formulaire}
        onSubmit={envoyer}
        className="relative flex-shrink-0 border-t border-sable bg-papier px-3 pb-[calc(18px+env(safe-area-inset-bottom))] pt-2.5 lg:px-6 lg:pb-[18px] lg:pt-3.5"
      >
        <PotDeMiel valeur={site} onValeur={setSite} />
        <div className="mx-auto flex max-w-[760px] flex-col gap-2.5 lg:gap-3">
          {identiteAffichee ? (
            <div className="flex flex-col gap-2 rounded-[18px] border border-or-clair bg-or-pale px-3.5 py-2.5">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-or-fonce">
                {profil ? "Modifier votre nom" : "Pour votre premier message"}
              </p>
              <ChampsProfil
                auteur={auteur}
                onAuteur={setAuteur}
                role={role}
                onRole={setRole}
                organisation={organisation}
                onOrganisation={setOrganisation}
              />
            </div>
          ) : (
            profil && (
              <p className="flex items-center gap-2 text-[13.5px] text-encre-douce">
                <Avatar nom={profil.auteur} role={profil.role} className="h-[22px] w-[22px] text-[11.5px]" />
                <span className="min-w-0 flex-1 truncate">
                  Vous : <strong className="font-bold text-encre">{profil.auteur}</strong> · {ROLES[profil.role]?.libelle}
                  {profil.organisation && ` · ${profil.organisation}`}
                </span>
                <button type="button" onClick={modifierIdentite} className="font-bold text-coeur hover:underline">
                  Modifier
                </button>
              </p>
            )
          )}
          {coordination && <ChoixType type={type} onType={choisirType} />}
          {type === "urgence" && (
            <p className="flex items-start gap-2 rounded-xl bg-[#FFF4F2] px-3 py-2 text-[13.5px] leading-snug text-coeur-fonce">
              <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
              <span>
                Danger pour la vie : <strong>appelez d’abord le 15, le 112 ou le 115.</strong> Ici, on prévient les équipes proches. Ni nom ni photo.
              </span>
            </p>
          )}
          <div className="flex items-end gap-2 lg:gap-2.5">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Votre message</span>
              <textarea
                ref={zoneTexte}
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(min-width: 1024px)").matches) {
                    e.preventDefault();
                    formulaire.current?.requestSubmit();
                  }
                }}
                rows={1}
                maxLength={1200}
                placeholder={type ? TYPES_MESSAGE[type].placeholder : coordination ? "Écrire à toutes les maraudes…" : "Écrire à tout le canal…"}
                className="block max-h-[140px] min-h-12 w-full resize-none rounded-3xl border border-sable-fonce bg-creme px-[18px] py-3 text-base leading-snug text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25 lg:min-h-[50px] lg:px-5"
              />
            </label>
            <button
              type="submit"
              disabled={envoi}
              className="inline-flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-coeur text-white shadow-[0_10px_22px_-12px_rgb(201_36_44/0.7)] transition-colors hover:bg-coeur-fonce disabled:opacity-60 lg:h-[50px] lg:w-[50px]"
            >
              <Send className="h-5 w-5" aria-hidden />
              <span className="sr-only">Envoyer</span>
            </button>
          </div>
          {erreur && (
            <p role="alert" className="text-sm font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
