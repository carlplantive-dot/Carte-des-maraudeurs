"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, Lock, Plus, Send } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import {
  BandeauUrgence,
  type ElementSuivi,
  EtiquetteType,
  type Onglet,
  OngletsCoordination,
  SuiviActions,
} from "@/components/communaute/Coordination";
import {
  FeuilleBesoin,
  FeuilleCode,
  type Etape,
  etapesEquipe,
  FeuilleItineraire,
  FeuilleQui,
  FeuilleZone,
  FormulaireCode,
  type Identite,
} from "@/components/communaute/CoordinationSoir";
import FilCoordination from "@/components/coordination/FilCoordination";
import { AlertesConfidentialite, type EnvoiFil, FeuilleCharte, FeuillePhrases } from "@/components/coordination/PrevenirEquipes";
import QuartierCeSoir from "@/components/coordination/QuartierCeSoir";
import { Avatar, ChampsProfil, Profil, useProfil } from "@/components/echanges/Profil";
import { PotDeMiel } from "@/components/formulaires/Champs";
import { CANAUX, RAPPEL_CANAL, ROLES } from "@/data/canaux";
import { alertesConfidentialite, aSuivre, COORDINATION_RESERVEE, couvertureDuSoir, type Periode, periodeDuMoment, TYPES_MESSAGE } from "@/data/coordination";
import { LIEU } from "@/data/lieux";
import type { ZoneId } from "@/data/zones";
import { lireCode, memoriserCode } from "@/lib/client/codeMaraudes";
import { EVENEMENT_GESTE, type GesteCoordination } from "@/lib/client/gestes";
import { useIntervalleVisible, useMaintenant, useRequeteMedia, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { marquerVu, useVu } from "@/lib/client/vu";
import { dateLongue } from "@/lib/format";
import type { RepasDuJour, Tournee } from "@/lib/echanges";
import {
  Besoin,
  CanalId,
  DonneesCoordination,
  EtatSuivi,
  MaraudeInscrite,
  Message,
  RoleAuteur,
  SignalementEquipes,
  TypeMessage,
} from "@/types/communaute";

interface Props {
  canal: CanalId;
  initial: DonneesCoordination;
  /** Rôle proposé par défaut à un nouveau venu. */
  roleParDefaut?: RoleAuteur;
  /**
   * La conversation n'est montrée que sur grand écran (liste des canaux sur
   * téléphone) : pas de rafraîchissement ni de « vu » tant qu'elle est cachée.
   */
  surOrdinateurSeulement?: boolean;
  /** Coordination : les maraudes prévues ce soir dans les fiches. */
  ceSoir?: Tournee[];
  /** Coordination : les repas du jour. */
  repas?: RepasDuJour[];
  /** Coordination : ouvrir la zone d'écriture sur ce type (anciens liens ?ecrire=…). */
  typeInitial?: TypeMessage;
  /** Coordination : l'onglet ouvert à l'arrivée. */
  ongletInitial?: Onglet;
  /** Coordination : un geste demandé depuis le bouton « Signaler » d'une autre page. */
  gesteInitial?: GesteCoordination;
  /** Coordination : les maraudes inscrites avec leurs groupes. */
  inscrites?: MaraudeInscrite[];
}

/** La feuille ouverte par-dessus la Coordination. */
type FeuilleOuverte =
  | { sorte: "besoin"; zone?: ZoneId }
  | { sorte: "itineraire"; etapes: Etape[] }
  | { sorte: "zone"; zone: ZoneId }
  | { sorte: "code"; message?: string }
  | { sorte: "qui" }
  | { sorte: "phrases" }
  | { sorte: "charte" };

/** « J'y vais » demandé avant de connaître le prénom : fait dès qu'on le connaît. */
type ActionEnAttente =
  | { sorte: "message"; message: Message; etat: EtatSuivi }
  | { sorte: "signalement"; signalement: SignalementEquipes; action: "prendre" | "resoudre" };

type Reponse = DonneesCoordination & { inchange?: boolean };

const URL_REGEX = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"»])/g;
const AUCUN: string[] = [];
const AUCUNE_TOURNEE: Tournee[] = [];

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

/** Le fil des équipes, quand on n'a pas (encore) le code. */
function FilVerrouille({ onValide }: { onValide: (code: string, donnees: DonneesCoordination) => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-8">
      <div className="mx-auto flex max-w-[420px] flex-col gap-4">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-nuit text-or">
          <Lock className="h-7 w-7" aria-hidden />
        </span>
        <div className="text-center">
          <h2 className="font-display text-[21px] font-extrabold leading-tight text-nuit">Le fil est réservé aux équipes de maraude</h2>
          <p className="mt-1.5 text-[15px] leading-snug text-encre-douce">
            Les équipes s’y échangent les lieux précis, les besoins et les urgences. Entrez le code d’équipe : il reste sur ce téléphone.
          </p>
        </div>
        <FormulaireCode onValide={onValide} />
      </div>
    </div>
  );
}

/** Ce qu'un passant a signalé, tel que le renvoie l'espace des maraudes. */
function versSignalement(b: Besoin): SignalementEquipes {
  return {
    id: b.id,
    creeLe: b.creeLe,
    pourQui: b.pourQui,
    lieu: b.lieu,
    description: b.description,
    types: b.types,
    personnes: b.personnes,
    urgence: b.urgence,
    statut: b.statut,
    priseEnChargePar: b.priseEnChargePar,
  };
}

/** Une conversation de canal ; pour la Coordination, aussi l'onglet « Ce soir » et les gestes des équipes. */
export default function Canal({
  canal,
  initial,
  roleParDefaut = "benevole",
  surOrdinateurSeulement = false,
  ceSoir = AUCUNE_TOURNEE,
  repas = [],
  typeInitial,
  ongletInitial,
  gesteInitial,
  inscrites = [],
}: Props) {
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
  const [texte, setTexte] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // Veille Paris Centre : la charte du Fil acceptée sur ce téléphone, le message qui l'attend,
  // et l'alerte « ça ressemble à un prénom » vue avant d'envoyer quand même.
  const [charteAcceptee, setCharteAcceptee] = useStockageLocal<boolean>("vpc-charte-fil", false);
  const [envoiEnAttente, setEnvoiEnAttente] = useState<EnvoiFil | null>(null);
  const [alerteVue, setAlerteVue] = useState(false);
  const [onglet, setOnglet] = useState<Onglet>(coordination ? (ongletInitial ?? (typeInitial ? "fil" : "soir")) : "fil");
  const [enCours, setEnCours] = useState<string | null>(null);
  // Coordination : le code d'équipe, et ce qu'il ouvre.
  const [code, setCode] = useState<string | null>(null);
  const [verrouille, setVerrouille] = useState(!!initial.verrouille);
  const [compteASuivre, setCompteASuivre] = useState(initial.compteASuivre ?? 0);
  const [signalements, setSignalements] = useState<SignalementEquipes[]>(initial.signalements ?? []);
  const [suiviSignalements, setSuiviSignalements] = useState(initial.suiviSignalements);
  const [versionSignalements, setVersionSignalements] = useState(initial.versionSignalements);
  const [horsLigne, setHorsLigne] = useState(false);
  const echecs = useRef(0);
  const [majLe, setMajLe] = useState<number | null>(null);
  const [feuille, setFeuille] = useState<FeuilleOuverte | null>(null);
  const [gesteEnAttente, setGesteEnAttente] = useState<GesteCoordination | null>(null);
  const [actionEnAttente, setActionEnAttente] = useState<ActionEnAttente | null>(null);
  const maintenant = useMaintenant();
  const vu = useVu(canal);
  const fil = useRef<HTMLDivElement>(null);
  const zoneTexte = useRef<HTMLTextAreaElement>(null);
  const collerEnBas = useRef(true);
  const formulaire = useRef<HTMLFormElement>(null);

  const appliquer = useCallback(
    (d: DonneesCoordination) => {
      setVersion(d.version);
      setMessages(d.messages);
      if (!coordination) return;
      setVerrouille(!!d.verrouille);
      setCompteASuivre(d.compteASuivre ?? 0);
      setSignalements(d.signalements ?? []);
      setSuiviSignalements(d.suiviSignalements);
      setVersionSignalements(d.versionSignalements);
    },
    [coordination]
  );

  /** Le code n'est plus le bon (il a changé) : on referme tout ce qu'il ouvrait. */
  const codeRefuse = useCallback(() => {
    memoriserCode(null);
    setCode(null);
    setSignalements([]);
    setVersionSignalements(undefined);
    setVersion(-1); // la prochaine lecture recharge la vue sans code
    if (!COORDINATION_RESERVEE) return; // le fil reste ouvert à tous
    setVerrouille(true);
    setMessages((l) => l.filter((m) => m.type === "trajet" && m.zones?.length).map((m) => ({ ...m, texte: "" })));
  }, []);

  const rafraichir = useCallback(async () => {
    const jeton = coordination ? code : null;
    const vs = coordination && versionSignalements !== undefined ? `&vs=${versionSignalements}` : "";
    const r = await requete<Reponse>(`/api/canaux/${canal}?v=${version}${vs}`, { jeton: jeton ?? undefined });
    // « Hors ligne » seulement après deux échecs de suite : un raté du réseau ne doit pas inquiéter.
    if (coordination) {
      echecs.current = r.statut === 0 ? echecs.current + 1 : 0;
      setHorsLigne(echecs.current >= 2);
    }
    if (!r.ok || !r.donnees) return;
    if (coordination) setMajLe(Date.now());
    if (jeton && (r.donnees.verrouille || r.donnees.codeInvalide)) return codeRefuse();
    if (r.donnees.inchange || !r.donnees.messages) return;
    appliquer(r.donnees);
  }, [appliquer, canal, code, codeRefuse, coordination, version, versionSignalements]);
  const ecranLarge = useRequeteMedia("(min-width: 1024px)");
  const visible = !surOrdinateurSeulement || ecranLarge;
  // La coordination se met à jour plus souvent : on s'y coordonne en direct.
  useIntervalleVisible(rafraichir, coordination ? 5_000 : 8_000, visible);

  // Toujours au plus récent, sauf si la personne remonte lire l'historique.
  useLayoutEffect(() => {
    const el = fil.current;
    // La Coordination se lit du plus récent au plus ancien : rien à faire défiler.
    if (el && collerEnBas.current && !coordination) el.scrollTop = el.scrollHeight;
  }, [messages, onglet, coordination]);

  // Le dernier message vu (pastilles des nouveaux messages) : seulement quand le fil est sous les yeux.
  const filOuvert = visible && (!coordination || (onglet === "fil" && !verrouille));
  useEffect(() => {
    const dernier = messages[messages.length - 1];
    if (dernier && filOuvert) marquerVu(canal, dernier.creeLe);
  }, [canal, messages, filOuvert]);

  // La zone d'écriture grandit avec le texte, jusqu'à cinq lignes environ.
  useLayoutEffect(() => {
    const el = zoneTexte.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [texte]);

  const identiteAffichee = !profil || edition;
  const visibles = messages.filter((m) => !masques.includes(m.id));

  /** Le profil retenu pour la suite (et sur ce téléphone). */
  const retenirProfil = (p: Profil) => {
    setProfilSession(p);
    setProfilStocke(p);
  };

  // ── Veille Paris Centre : le Fil, signé par la maraude ───────────────────
  const signature = profil?.organisation?.trim() || null;
  // « À Sant'Egidio : … » ne doit pas faire croire à un prénom.
  const alertesTexte = coordination ? alertesConfidentialite(texte.replace(/^À [^:\n]{1,60} : /, "")) : [];

  /**
   * Envoie au Fil, au nom de la maraude (le prénom ne part pas). Sans charte
   * acceptée ou sans maraude, la charte d'abord : le message attend.
   */
  const publierFil = async (corps: EnvoiFil, maraude?: string): Promise<string | null> => {
    const nom = maraude ?? (charteAcceptee ? signature : null);
    if (!nom) {
      setEnvoiEnAttente(corps);
      setFeuille({ sorte: "charte" });
      return null;
    }
    const { libre, ...envoi } = corps;
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, {
      corps: { ...envoi, auteur: nom.slice(0, 40), role: profil?.role ?? roleParDefaut, site: "" },
      jeton: code ?? undefined,
    });
    if (!r.ok) {
      if (r.statut === 401) codeRefuse();
      return r.erreur ?? "L’envoi a échoué.";
    }
    const nouveau = r.donnees?.message;
    if (nouveau) {
      setMesMessages([...mesMessages.slice(-199), nouveau.id]);
      setMessages((l) => [...l.filter((m) => m.id !== nouveau.id), nouveau]);
    }
    if (libre) {
      setTexte("");
      setAlerteVue(false);
    }
    setFeuille(null);
    setOnglet("fil");
    fil.current?.scrollTo({ top: 0 });
    return null;
  };

  const accepterCharte = async (maraude: string) => {
    setCharteAcceptee(true);
    retenirProfil({ auteur: profil?.auteur ?? maraude, role: profil?.role ?? roleParDefaut, organisation: maraude });
    const attente = envoiEnAttente;
    setEnvoiEnAttente(null);
    setFeuille(null);
    if (!attente) return;
    setEnvoi(true);
    const e = await publierFil(attente, maraude);
    setEnvoi(false);
    if (e) setErreur(e);
  };

  /** Le message libre : relu pour les prénoms et adresses, puis envoyé. */
  const envoyerLibre = async (quandMeme = false) => {
    setErreur(null);
    if (texte.trim().length < 2) {
      setErreur("Votre message est vide.");
      return;
    }
    if (alertesTexte.length && !quandMeme) {
      setAlerteVue(true);
      return;
    }
    setEnvoi(true);
    const e = await publierFil({ type: "info", texte: texte.trim(), libre: true });
    setEnvoi(false);
    if (e) setErreur(e);
  };

  /** « Contacter l'équipe » : un message qui lui est adressé, dans le Fil. */
  const ecrireA = (nom: string) => {
    setOnglet("fil");
    setFeuille(null);
    setTexte((t) => (t.startsWith(`À ${nom} : `) ? t : `À ${nom} : ${t.replace(/^À [^:\n]{1,60} : /, "")}`));
    requestAnimationFrame(() => {
      const el = zoneTexte.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coordination) return envoyerLibre();
    setErreur(null);
    const p: Profil | null = identiteAffichee ? { auteur: auteur.trim(), role, organisation: organisation.trim() || undefined } : profil;
    if (!p || p.auteur.length < 2) {
      setErreur("Indiquez votre prénom ou un pseudo.");
      return;
    }
    if (texte.trim().length < 2) {
      setErreur("Votre message est vide.");
      return;
    }
    setEnvoi(true);
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, {
      corps: { ...p, texte, site },
    });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’envoi a échoué.");
      return;
    }
    retenirProfil(p);
    setEdition(false);
    setTexte("");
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

  // ── Ce soir : qui passe où, ce qui est à suivre ──────────────────────────
  // « Aujourd'hui » / « Ce soir » : choisi à la main, sinon selon l'heure (Ce soir dès 17 h 30).
  const [periodeChoisie, setPeriode] = useState<Periode | null>(null);
  const periode = periodeChoisie ?? (maintenant ? periodeDuMoment(maintenant) : "soir");
  const couverture = couvertureDuSoir(coordination ? visibles : [], maintenant ?? undefined, periode);
  const nomEquipe = profil ? (profil.organisation || profil.auteur).toLowerCase() : null;
  const monEquipe = nomEquipe ? couverture.equipes.find((e) => e.nom.toLowerCase() === nomEquipe) : undefined;
  const suivis = coordination && !verrouille ? aSuivre(visibles, maintenant ?? undefined) : [];
  // Une urgence que personne n'a encore prise passe avant tout.
  const urgentes = suivis.filter((m) => m.type === "urgence" && m.suivi?.etat === "ouvert");
  const urgenceOuverte = urgentes[0];
  const autres: ElementSuivi[] = [
    ...suivis.filter((m) => !urgentes.includes(m)).map((message) => ({ sorte: "message" as const, message })),
    ...signalements.map((signalement) => ({ sorte: "signalement" as const, signalement })),
  ].sort((a, b) => {
    const urgence = (e: ElementSuivi) => Number(e.sorte === "message" && e.message.type === "urgence");
    const date = (e: ElementSuivi) => (e.sorte === "message" ? e.message.creeLe : e.signalement.creeLe);
    return urgence(b) - urgence(a) || date(b).localeCompare(date(a));
  });
  const marqueurs: Partial<Record<ZoneId, string>> = {};
  for (const m of [...suivis].reverse()) for (const z of m.zones ?? []) marqueurs[z] = TYPES_MESSAGE[m.type!].couleur;
  const nbNouveaux = vu ? visibles.filter((m) => m.creeLe > vu && !mesMessages.includes(m.id)).length : 0;

  // ── Les gestes : partir en maraude, signaler un besoin, écrire ──────────
  const ouvrirItineraire = (ajout?: Etape) => {
    let etapes: Etape[] = monEquipe ? etapesEquipe(monEquipe) : [];
    if (ajout && !etapes.some((e) => e.sorte === ajout.sorte && e.id === ajout.id)) {
      if (ajout.sorte === "lieu") {
        // Le lieu remplace sa zone si elle était annoncée sans lieu précis.
        const z = LIEU[ajout.id].zone;
        const i = etapes.findIndex((e) => e.sorte === "zone" && e.id === z);
        etapes = i >= 0 ? [...etapes.slice(0, i), ajout, ...etapes.slice(i + 1)] : [...etapes, ajout];
      } else if (!etapes.some((e) => e.sorte === "lieu" && LIEU[e.id].zone === ajout.id)) etapes = [...etapes, ajout];
    }
    setFeuille({ sorte: "itineraire", etapes });
  };

  /** Un besoin ou un don : les phrases toutes faites ; le reste : un message libre. */
  const ecrireType = (t: TypeMessage) => {
    setOnglet("fil");
    collerEnBas.current = true;
    if (t === "besoin" || t === "distribuer") {
      setFeuille({ sorte: "phrases" });
      return;
    }
    setFeuille(null);
    requestAnimationFrame(() => zoneTexte.current?.focus());
  };

  const executerGeste = (g: GesteCoordination, verrou: boolean) => {
    if (verrou) {
      setGesteEnAttente(g);
      setFeuille({ sorte: "code" });
    } else if (g === "itineraire") setOnglet("soir");
    else ecrireType(g);
  };
  const geste = useRef(executerGeste);
  useEffect(() => {
    geste.current = executerGeste;
  });

  const verrouilleRef = useRef(verrouille);
  useEffect(() => {
    verrouilleRef.current = verrouille;
  }, [verrouille]);

  // Le bouton « Signaler » de la barre du bas, quand on est déjà sur la page.
  useEffect(() => {
    if (!coordination) return;
    const surGeste = (e: Event) => geste.current((e as CustomEvent<GesteCoordination>).detail, verrouilleRef.current);
    window.addEventListener(EVENEMENT_GESTE, surGeste);
    return () => window.removeEventListener(EVENEMENT_GESTE, surGeste);
  }, [coordination]);

  // À l'arrivée : le code d'équipe gardé sur ce téléphone, puis le geste demandé (/coordination?geste=…).
  useEffect(() => {
    if (!coordination) return;
    let actif = true;
    const memorise = lireCode();
    const demande = gesteInitial;
    if (demande) {
      const url = new URL(window.location.href);
      url.searchParams.delete("geste");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
    const lancer = (verrou: boolean) => {
      if (actif && demande) geste.current(demande, verrou);
    };
    if (!memorise) {
      void Promise.resolve().then(() => lancer(!!initial.verrouille));
    } else {
      void requete<Reponse>("/api/canaux/coordination", { jeton: memorise }).then((r) => {
        if (!actif) return;
        if (r.statut === 0) {
          // Pas de réseau : on garde le code, la prochaine lecture dira s'il est bon.
          setCode(memorise);
          setHorsLigne(true);
          lancer(false);
        } else if (r.ok && r.donnees && !r.donnees.verrouille && !r.donnees.codeInvalide) {
          setCode(memorise);
          setMajLe(Date.now());
          appliquer(r.donnees);
          lancer(false);
        } else {
          // Un code qui n'est plus le bon : ce téléphone l'oublie.
          if (r.ok && (r.donnees?.verrouille || r.donnees?.codeInvalide)) memoriserCode(null);
          lancer(!!initial.verrouille);
        }
      });
    }
    return () => {
      actif = false;
    };
    // Une seule fois, à l'arrivée sur la page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Le bon code vient d'être saisi : tout s'ouvre, et le geste en attente reprend. */
  const validerCode = (c: string, donnees: DonneesCoordination) => {
    memoriserCode(c);
    setCode(c);
    setHorsLigne(false);
    setMajLe(Date.now());
    appliquer(donnees);
    setFeuille(null);
    if (gesteEnAttente) {
      setGesteEnAttente(null);
      executerGeste(gesteEnAttente, false);
    }
  };

  const fermerFeuille = () => {
    setFeuille(null);
    setGesteEnAttente(null);
    setActionEnAttente(null);
  };

  // Les feuilles « Il manque quelque chose » et « Je pars en maraude » : envoi direct, prénom demandé une seule fois.
  const publierFeuille = async (corps: Record<string, unknown>, identite?: Identite): Promise<string | null> => {
    const p: Profil | null = identite
      ? { auteur: identite.auteur.trim(), role: profil?.role ?? roleParDefaut, organisation: identite.organisation?.trim() || undefined }
      : profil;
    if (!p) return "Indiquez votre prénom.";
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, { corps: { ...p, ...corps, site: "" }, jeton: code ?? undefined });
    if (!r.ok) {
      if (r.statut === 401) codeRefuse();
      return r.erreur ?? "L’envoi a échoué.";
    }
    retenirProfil(p);
    const nouveau = r.donnees?.message;
    if (nouveau) {
      setMesMessages([...mesMessages.slice(-199), nouveau.id]);
      setMessages((l) => [...l.filter((m) => m.id !== nouveau.id), nouveau]);
    }
    setFeuille(null);
    setOnglet("soir");
    return null;
  };

  // « J'y vais », « Je m'en occupe », « Réglé » sur un message
  const changerEtat = async (m: Message, etat: EtatSuivi, qui: Profil | null = profil) => {
    if (!qui && etat !== "ouvert") {
      setActionEnAttente({ sorte: "message", message: m, etat });
      setFeuille({ sorte: "qui" });
      return;
    }
    setErreur(null);
    setEnCours(m.id);
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, {
      methode: "PATCH",
      // Dans le Fil, c'est la maraude qui s'en occupe, pas un prénom.
      corps: { id: m.id, etat, par: (qui?.organisation || qui?.auteur)?.slice(0, 40) },
      jeton: code ?? undefined,
    });
    setEnCours(null);
    if (!r.ok || !r.donnees?.message) {
      if (r.statut === 401) codeRefuse();
      setErreur(r.erreur ?? "La mise à jour a échoué.");
      return;
    }
    const maj = r.donnees.message;
    setMessages((l) => l.map((x) => (x.id === maj.id ? maj : x)));
  };

  // « J'y vais » / « Réglé » sur le signalement d'un passant (comme dans l'Espace maraudes)
  const changerSignalement = async (s: SignalementEquipes, action: "prendre" | "resoudre", qui: Profil | null = profil) => {
    if (!qui) {
      setActionEnAttente({ sorte: "signalement", signalement: s, action });
      setFeuille({ sorte: "qui" });
      return;
    }
    setErreur(null);
    setEnCours(s.id);
    const par = (qui.organisation ? `${qui.auteur} (${qui.organisation})` : qui.auteur).slice(0, 60);
    const r = await requete<{ besoin?: Besoin }>(`/api/besoins/${s.id}`, { methode: "PATCH", corps: { action, par }, jeton: code ?? undefined });
    setEnCours(null);
    if (!r.ok || !r.donnees?.besoin) {
      if (r.statut === 401 || r.statut === 403) codeRefuse();
      setErreur(r.erreur ?? "La mise à jour a échoué.");
      return;
    }
    const maj = versSignalement(r.donnees.besoin);
    setSignalements((l) => (maj.statut === "resolu" ? l.filter((x) => x.id !== maj.id) : l.map((x) => (x.id === maj.id ? maj : x))));
  };

  const validerQui = (i: Identite) => {
    const p: Profil = { auteur: i.auteur, role: roleParDefaut, organisation: i.organisation };
    retenirProfil(p);
    setFeuille(null);
    const action = actionEnAttente;
    setActionEnAttente(null);
    if (action?.sorte === "message") void changerEtat(action.message, action.etat, p);
    if (action?.sorte === "signalement") void changerSignalement(action.signalement, action.action, p);
  };

  // Anciens liens ?ecrire=… : les phrases, ou la zone d'écriture prête.
  useEffect(() => {
    if (!coordination || !typeInitial || typeInitial === "trajet") return;
    if (typeInitial === "besoin" || typeInitial === "distribuer") setFeuille({ sorte: "phrases" });
    else zoneTexte.current?.focus();
  }, [coordination, typeInitial]);

  const zoneOuverte = feuille?.sorte === "zone" ? feuille.zone : null;
  const elementsZone: ElementSuivi[] = zoneOuverte
    ? suivis.filter((m) => m.zones?.includes(zoneOuverte)).map((message) => ({ sorte: "message" as const, message }))
    : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-creme">
      {coordination && (
        <OngletsCoordination
          onglet={onglet}
          onOnglet={(o) => {
            setOnglet(o);
            if (o === "fil") collerEnBas.current = true;
          }}
          nbUrgences={urgentes.length}
          nbNouveaux={onglet === "fil" ? 0 : nbNouveaux}
          verrouille={verrouille}
        />
      )}
      {coordination && onglet === "soir" && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FBFAF7] px-3.5 pb-10 pt-3 lg:px-6 lg:pb-8 lg:pt-5">
          <QuartierCeSoir
            messages={visibles}
            urgentes={urgentes}
            tournees={ceSoir}
            initiales={inscrites}
            maintenant={maintenant}
            horsLigne={horsLigne}
            majLe={majLe}
            profil={profil}
            onProfil={retenirProfil}
            onVoirFil={() => {
              setOnglet("fil");
              collerEnBas.current = true;
            }}
            onEcrireA={ecrireA}
          />
        </div>
      )}
      {coordination && onglet === "soir" && erreur && (
        <div
          role="alert"
          className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[1150] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-nuit px-4 py-3 text-[14.5px] font-semibold leading-snug text-white shadow-[0_14px_36px_-12px_rgb(11_20_40/0.6)] lg:bottom-6"
        >
          <span className="min-w-0 flex-1">{erreur}</span>
          <button type="button" onClick={() => setErreur(null)} className="h-10 flex-shrink-0 rounded-xl px-3 font-bold text-or hover:bg-white/10">
            OK
          </button>
        </div>
      )}

      {feuille?.sorte === "besoin" && (
        <FeuilleBesoin besoinIdentite={!profil} zoneInitiale={feuille.zone} onFermer={fermerFeuille} onEnvoyer={publierFeuille} />
      )}
      {feuille?.sorte === "itineraire" && (
        <FeuilleItineraire
          identite={profil ? { auteur: profil.auteur, organisation: profil.organisation } : null}
          autres={couverture.equipes.filter((e) => e !== monEquipe)}
          etapesInitiales={feuille.etapes}
          departInitial={monEquipe?.depart}
          maintenant={maintenant}
          onFermer={fermerFeuille}
          onEnvoyer={publierFeuille}
        />
      )}
      {feuille?.sorte === "zone" && (
        <FeuilleZone
          zone={feuille.zone}
          couverture={couverture}
          elements={elementsZone}
          verrouille={verrouille}
          maintenant={maintenant}
          enCours={enCours}
          onZone={(zone) => setFeuille({ sorte: "zone", zone })}
          onFermer={fermerFeuille}
          onPasser={() => ouvrirItineraire({ sorte: "zone", id: feuille.zone })}
          onBesoin={() => setFeuille({ sorte: "besoin", zone: feuille.zone })}
          onCode={() => setFeuille({ sorte: "code" })}
          onEtat={(m, etat) => void changerEtat(m, etat)}
          onSignalement={(s, action) => void changerSignalement(s, action)}
        />
      )}
      {feuille?.sorte === "code" && <FeuilleCode onFermer={fermerFeuille} onValide={validerCode} message={feuille.message} />}
      {feuille?.sorte === "qui" && <FeuilleQui onFermer={fermerFeuille} onValider={validerQui} />}
      {feuille?.sorte === "phrases" && (
        <FeuillePhrases
          signature={charteAcceptee ? signature : null}
          onFermer={fermerFeuille}
          onEnvoyer={publierFil}
          onMessageLibre={() => {
            setFeuille(null);
            setOnglet("fil");
            requestAnimationFrame(() => zoneTexte.current?.focus());
          }}
        />
      )}
      {feuille?.sorte === "charte" && (
        <FeuilleCharte
          maraudeInitiale={signature ?? ""}
          dejaAcceptee={charteAcceptee}
          envoiEnAttente={!!envoiEnAttente}
          onFermer={() => {
            setEnvoiEnAttente(null);
            fermerFeuille();
          }}
          onAccepter={(m) => void accepterCharte(m)}
        />
      )}

      {coordination && onglet === "fil" && verrouille && <FilVerrouille onValide={validerCode} />}

      {(!coordination || (onglet === "fil" && !verrouille)) &&
        (urgenceOuverte ? (
          <BandeauUrgence message={urgenceOuverte} maintenant={maintenant} onVoir={() => setOnglet("soir")} />
        ) : coordination ? null : (
          <Consigne canal={canal} />
        ))}

      <div
        hidden={coordination && (onglet !== "fil" || verrouille)}
        ref={fil}
        onScroll={(e) => {
          const el = e.currentTarget;
          collerEnBas.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-3 lg:px-6"
        aria-live="polite"
        aria-label={`Messages du canal ${infos.nom}`}
      >
        {coordination ? (
          <FilCoordination
            messages={visibles}
            mesMessages={mesMessages}
            maintenant={maintenant}
            enCours={enCours}
            onEtat={(x, etat) => void changerEtat(x, etat)}
            onMasquer={(id) => setMasques((l) => [...l, id])}
            onContacter={ecrireA}
            onCharte={() => setFeuille({ sorte: "charte" })}
          />
        ) : (
        <ol className="mx-auto flex min-h-full max-w-[760px] flex-col justify-end gap-2">
            {visibles.length === 0 && (
              <li className="my-auto py-8 text-center text-[15px] text-encre-douce">
                {coordination ? "Aucun message pour l’instant. Écrivez aux équipes du quartier." : "Aucun message pour l’instant. Lancez la conversation !"}
              </li>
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
                      {m.suivi && <SuiviActions message={m} onEtat={(x, etat) => void changerEtat(x, etat)} enCours={enCours === m.id} />}
                    </div>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        )}
      </div>

      <form
        hidden={coordination && (onglet !== "fil" || verrouille)}
        ref={formulaire}
        onSubmit={envoyer}
        className="relative flex-shrink-0 border-t border-sable bg-papier px-3 pb-[calc(22px+env(safe-area-inset-bottom))] pt-2.5 lg:px-6 lg:pb-[18px] lg:pt-3.5"
      >
        <PotDeMiel valeur={site} onValeur={setSite} />
        <div className="mx-auto flex max-w-[760px] flex-col gap-2 lg:gap-2.5">
          {coordination && alertesTexte.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-xl bg-[#FFF4F2] px-3 py-2">
              <AlertesConfidentialite alertes={alertesTexte} />
              {alerteVue && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => zoneTexte.current?.focus()}
                    className="h-9 rounded-full bg-nuit px-3.5 text-[13.5px] font-bold text-white hover:bg-nuit-claire"
                  >
                    Corriger
                  </button>
                  <button
                    type="button"
                    onClick={() => void envoyerLibre(true)}
                    disabled={envoi}
                    className="h-9 rounded-full px-3 text-[13.5px] font-bold text-[#8E1B22] underline-offset-2 hover:underline disabled:opacity-60"
                  >
                    Envoyer quand même
                  </button>
                </div>
              )}
            </div>
          )}
          {!coordination &&
            (identiteAffichee ? (
              <div className="flex flex-col gap-2 rounded-[18px] border border-or-clair bg-or-pale px-3.5 py-2.5">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-or-fonce">{profil ? "Modifier votre nom" : "Pour votre premier message"}</p>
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
            ))}
          <div className="flex items-end gap-2 lg:gap-2.5">
            {coordination && (
              <button
                type="button"
                onClick={() => setFeuille({ sorte: "phrases" })}
                aria-label="Phrases toutes faites"
                className={`flex h-12 flex-shrink-0 items-center justify-center gap-1.5 rounded-full bg-or font-bold text-nuit transition-colors hover:bg-or-fonce hover:text-white lg:h-[50px] ${
                  texte ? "w-12 lg:w-[50px]" : "pl-3.5 pr-4 text-[15.5px]"
                }`}
              >
                <Plus className="h-5 w-5" strokeWidth={2.6} aria-hidden />
                {!texte && "Phrases"}
              </button>
            )}
            <label className="min-w-0 flex-1">
              <span className="sr-only">Votre message</span>
              <textarea
                ref={zoneTexte}
                value={texte}
                onChange={(e) => {
                  setTexte(e.target.value);
                  setAlerteVue(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(min-width: 1024px)").matches) {
                    e.preventDefault();
                    formulaire.current?.requestSubmit();
                  }
                }}
                rows={1}
                maxLength={coordination ? 500 : 1200}
                placeholder={coordination ? "Écrire un message…" : "Écrire à tout le canal…"}
                className="block max-h-[140px] min-h-12 w-full resize-none rounded-3xl border border-sable-fonce bg-creme px-[18px] py-3 text-base leading-snug text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25 lg:min-h-[50px] lg:px-5"
              />
            </label>
            <button
              type="submit"
              disabled={envoi}
              className={`inline-flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:opacity-60 lg:h-[50px] lg:w-[50px] ${
                coordination ? "bg-nuit hover:bg-nuit-claire" : "bg-coeur shadow-[0_10px_22px_-12px_rgb(201_36_44/0.7)] hover:bg-coeur-fonce"
              }`}
            >
              <Send className="h-5 w-5" aria-hidden />
              <span className="sr-only">Envoyer</span>
            </button>
          </div>
          {coordination && (
            <p className="-mt-0.5 flex items-center gap-1.5 px-1 text-[12.5px] leading-snug text-encre-douce">
              {charteAcceptee && signature ? (
                <>
                  <span className="min-w-0 truncate">
                    Au nom de <strong className="font-bold text-encre">{signature}</strong>, sans votre prénom
                  </span>
                  <button type="button" onClick={() => setFeuille({ sorte: "charte" })} className="flex-shrink-0 font-bold text-[#2F6FC0] hover:underline">
                    Modifier
                  </button>
                </>
              ) : (
                "Des situations et des lieux publics : ni nom, ni adresse."
              )}
            </p>
          )}
          {erreur && (onglet === "fil" || !coordination) && (
            <p role="alert" className="text-sm font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
