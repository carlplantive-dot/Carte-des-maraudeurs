"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, Clock, HandHelping, MapPin, Navigation, Pencil, Plus, Repeat, Send, TriangleAlert, X } from "lucide-react";
import { heureCourte as heureBrute } from "@/data/coordination";
import { LIEU, LIEUX_CLES } from "@/data/lieux";
import { JOURS_COURTS, JOURS_LONGS, libelleJours, lieuxCourts, type MaraudeDuSoir, maraudesDuSoir, soiree } from "@/data/maraudesInscrites";
import type { Profil } from "@/components/echanges/Profil";
import { useIntervalleVisible, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { lienItineraire } from "@/lib/contact";
import type { Tournee } from "@/lib/echanges";
import type { MaraudeInscrite, Message } from "@/types/communaute";
import type { ChoixLieux } from "@/components/coordination/CarteLieux";

const CarteLieux = dynamic(() => import("@/components/coordination/CarteLieux"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-[#F3EEE4]" />,
});

const CADRE = "rounded-2xl bg-white ring-1 ring-[#E4E6EB]";
const CHIP = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold";
const PETIT_TITRE = "text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#6B7280]";
const CHAMP = "h-11 w-full rounded-xl bg-white px-3 text-[16px] font-semibold text-nuit ring-1 ring-[#DADDE3] focus:outline-none focus:ring-2 focus:ring-or";
const AUCUNE: MaraudeInscrite[] = [];
const AUCUN_ID: string[] = [];

/** « 19 h 45 » sans retour à la ligne au milieu. */
const heureCourte = (hhmm?: string) => heureBrute(hhmm).replace(/ /g, "\u00a0");
const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${n} ${n > 1 ? motPluriel : mot}`;

/** Ce qui s'ouvre par-dessus la carte. */
type Vue =
  | { sorte: "carte" }
  | { sorte: "maraude"; id: string }
  | { sorte: "lieu"; id: string }
  | { sorte: "choisir" }
  | {
      sorte: "formulaire";
      mode: "ajouter" | "toujours" | "soir";
      maraude?: MaraudeInscrite;
      lieux?: string[];
      nom?: string;
    };

interface Props {
  /** Le fil (pour les itinéraires encore annoncés par message, depuis Cœur de Paris). */
  messages: Message[];
  /** Urgences que personne n'a encore prises. */
  urgentes: Message[];
  /** Les maraudes du jour dans les fiches du Programme. */
  tournees: Tournee[];
  initiales: MaraudeInscrite[];
  maintenant: number | null;
  horsLigne: boolean;
  majLe: number | null;
  profil: Profil | null;
  onProfil: (p: Profil) => void;
  onVoirFil: () => void;
  /** « Écrire à l'équipe » : le fil s'ouvre, adressé à cette maraude. */
  onEcrireA: (nom: string) => void;
}

export default function QuartierCeSoir({
  messages,
  urgentes,
  tournees,
  initiales,
  maintenant,
  horsLigne,
  majLe,
  profil,
  onProfil,
  onVoirFil,
  onEcrireA,
}: Props) {
  const [inscrites, setInscrites] = useState<MaraudeInscrite[]>(initiales ?? AUCUNE);
  const [version, setVersion] = useState<number | null>(null);
  const [vue, setVue] = useState<Vue>({ sorte: "carte" });
  const [mesMaraudes, setMesMaraudes] = useStockageLocal<string[]>("vpc-mes-maraudes", AUCUN_ID);

  const rafraichir = useCallback(async () => {
    const r = await requete<{
      version: number;
      maraudes?: MaraudeInscrite[];
      inchange?: boolean;
    }>(`/api/maraudes-inscrites${version !== null ? `?v=${version}` : ""}`);
    if (!r.ok || !r.donnees) return;
    setVersion(r.donnees.version);
    if (!r.donnees.inchange && r.donnees.maraudes) setInscrites(r.donnees.maraudes);
  }, [version]);
  useIntervalleVisible(rafraichir, 20_000);

  const quartier = useMemo(() => maraudesDuSoir(inscrites, messages, maintenant ?? undefined), [inscrites, messages, maintenant]);
  const { maraudes, passages, sansPassage, plusieurs, annulees } = quartier;
  const mienne = maraudes.find((m) => m.source === "inscrite" && mesMaraudes.includes(m.id));
  const miennesInscrites = inscrites.filter((m) => mesMaraudes.includes(m.id));
  const focus = vue.sorte === "maraude" ? vue.id : null;
  const nomsInscrits = new Set(inscrites.map((m) => m.nom.toLowerCase()));
  const sansTrajet = tournees.filter((t) => t.soir && !nomsInscrits.has(t.association.toLowerCase()) && !nomsInscrits.has(t.nom.toLowerCase()));
  const apresMidi = maintenant !== null && new Date(maintenant).getHours() < 17;

  const enregistrer = (m: MaraudeInscrite) => {
    setInscrites((l) => [m, ...l.filter((x) => x.id !== m.id)].filter((x) => !x.masque));
    if (!mesMaraudes.includes(m.id)) setMesMaraudes([...mesMaraudes, m.id]);
    setVersion(null);
  };

  /** « Changer ce soir » : ma maraude directement, sinon on choisit laquelle. */
  const changerCeSoir = () => {
    if (mienne?.inscrite) setVue({ sorte: "formulaire", mode: "soir", maraude: mienne.inscrite });
    else setVue({ sorte: "choisir" });
  };

  /** « J'y passe ce soir » depuis un lieu : ajouté au groupe qui a le moins de lieux. */
  const passerA = (lieu: string) => {
    const base = mienne?.inscrite;
    if (!base) {
      setVue({ sorte: "formulaire", mode: "ajouter", lieux: [lieu] });
      return;
    }
    setVue({ sorte: "formulaire", mode: "soir", maraude: base, lieux: mienne.lieux.includes(lieu) ? mienne.lieux : [...mienne.lieux, lieu] });
  };

  // Sur téléphone, la fiche ouverte (maraude, lieu) vient sous les yeux.
  const panneau = useRef<HTMLDivElement>(null);
  const cleVue = vue.sorte === "maraude" || vue.sorte === "lieu" ? `${vue.sorte}-${vue.id}` : vue.sorte;
  useEffect(() => {
    if (cleVue === "carte" || cleVue === "formulaire" || window.innerWidth >= 1024) return;
    panneau.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [cleVue]);
  // Le formulaire s'ouvre en haut.
  useEffect(() => {
    if (cleVue === "formulaire") panneau.current?.closest(".overflow-y-auto")?.scrollTo({ top: 0 });
  }, [cleVue]);

  if (vue.sorte === "formulaire") {
    return (
      <div ref={panneau}>
        <FormulaireMaraude
          mode={vue.mode}
          maraude={vue.maraude}
          lieuxInitiaux={vue.lieux}
          nomInitial={vue.nom}
          lieuxDuSoir={vue.maraude ? maraudes.find((m) => m.id === vue.maraude!.id)?.lieux : undefined}
          profil={profil}
          onProfil={onProfil}
          onFermer={() => setVue(vue.maraude ? { sorte: "maraude", id: vue.maraude.id } : { sorte: "carte" })}
          onEnregistre={(m) => {
            enregistrer(m);
            setVue(m.masque ? { sorte: "carte" } : { sorte: "maraude", id: m.id });
          }}
        />
      </div>
    );
  }

  const selection = vue.sorte === "maraude" ? maraudes.find((m) => m.id === vue.id) : undefined;
  const lieuOuvert = vue.sorte === "lieu" ? LIEU[vue.id] : undefined;
  const titreSoir = apresMidi ? "prévues ce soir" : "ce soir";

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-5">
      {/* Colonne carte */}
      <div className="flex flex-col gap-2.5">
        {urgentes.length > 0 && (
          <button
            type="button"
            onClick={onVoirFil}
            className="flex items-center gap-2.5 rounded-2xl border border-coeur-bord bg-[#FFF4F2] px-3 py-2.5 text-left"
          >
            <TriangleAlert className="h-5 w-5 flex-shrink-0 text-coeur" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-coeur-fonce">
              {pluriel(urgentes.length, "urgence")} sans personne : {urgentes[0].lieu ?? urgentes[0].texte}
            </span>
            <span className="text-[13.5px] font-bold text-coeur">Voir</span>
          </button>
        )}
        <div className="px-0.5">
          <p className="flex items-center justify-between text-[13px] text-[#6B7280]">
            <span className="first-letter:uppercase">{JOURS_LONGS[quartier.jour]} soir</span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${horsLigne ? "bg-[#C4291C]" : "bg-[#2E9E5B]"}`} />
              {horsLigne ? "Hors ligne" : majLe ? "À jour" : "En direct"}
            </span>
          </p>
          <h2 className="mt-0.5 text-[19px] font-extrabold leading-tight text-nuit">
            {maraudes.length ? `${pluriel(maraudes.length, "maraude")} ${titreSoir}` : `Aucune maraude inscrite ${titreSoir}`}
            {maraudes.length > 0 && (
              <>
                {" · "}
                <span className={sansPassage.length ? "text-nuit" : "text-[#2E7A4E]"}>
                  {LIEUX_CLES.length - sansPassage.length} lieux sur {LIEUX_CLES.length}
                </span>
              </>
            )}
          </h2>
        </div>
        <div className={`relative overflow-hidden ${CADRE}`}>
          <CarteLieux
            maraudes={maraudes}
            passages={passages}
            focus={focus}
            onLieu={(id) => setVue({ sorte: "lieu", id })}
            className="h-[min(46svh,390px)] lg:h-[min(64svh,560px)]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              setVue({
                sorte: "formulaire",
                mode: "ajouter",
                nom: profil?.organisation,
              })
            }
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-nuit text-[15px] font-bold text-white transition-colors hover:bg-nuit-claire"
          >
            <Plus className="h-5 w-5 text-or" aria-hidden /> Ajouter ma maraude
          </button>
          <button
            type="button"
            onClick={changerCeSoir}
            disabled={!maraudes.some((m) => m.source === "inscrite") && !miennesInscrites.length}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-[15px] font-bold text-nuit ring-1 ring-[#DADDE3] transition-colors hover:bg-[#F6F7F9] disabled:opacity-45"
          >
            <Pencil className="h-4 w-4" aria-hidden /> Changer ce soir
          </button>
        </div>
      </div>

      {/* Colonne liste / fiche */}
      <div ref={panneau} className="flex scroll-mt-3 flex-col gap-3">
        {selection ? (
          <FicheMaraude
            m={selection}
            passages={passages}
            sansPassage={sansPassage.map((l) => l.id)}
            mienne={mesMaraudes.includes(selection.id)}
            onFermer={() => setVue({ sorte: "carte" })}
            onEcrire={() => onEcrireA(selection.nom)}
            onPasser={passerA}
            onChanger={(mode) => selection.inscrite && setVue({ sorte: "formulaire", mode, maraude: selection.inscrite })}
            onMaraude={(id) => setVue({ sorte: "maraude", id })}
          />
        ) : lieuOuvert ? (
          <FicheLieu
            id={lieuOuvert.id}
            passages={passages[lieuOuvert.id] ?? []}
            onFermer={() => setVue({ sorte: "carte" })}
            onMaraude={(id) => setVue({ sorte: "maraude", id })}
            onPasser={() => passerA(lieuOuvert.id)}
            aMaMaraude={!!mienne}
          />
        ) : vue.sorte === "choisir" ? (
          <ChoisirMaraude
            maraudes={[
              ...maraudes.filter((m) => m.inscrite).map((m) => m.inscrite!),
              ...annulees,
              ...miennesInscrites.filter((x) => !maraudes.some((m) => m.id === x.id) && !annulees.includes(x)),
            ]}
            onFermer={() => setVue({ sorte: "carte" })}
            onChoisir={(m) => {
              setMesMaraudes([...new Set([...mesMaraudes, m.id])]);
              setVue({ sorte: "formulaire", mode: "soir", maraude: m });
            }}
          />
        ) : (
          <>
            {maraudes.length > 0 ? (
              <ul className={`flex flex-col overflow-hidden ${CADRE}`}>
                {maraudes.map((m) => (
                  <li key={m.id} className="border-b border-[#EEF0F3] last:border-b-0">
                    <button
                      type="button"
                      onClick={() => setVue({ sorte: "maraude", id: m.id })}
                      className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F8F9FA]"
                    >
                      <span className="mt-0.5 w-1.5 self-stretch rounded-full" style={{ background: m.couleur }} aria-hidden />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15.5px] font-bold leading-tight text-nuit">
                          {m.nom}{" "}
                          <span className="font-semibold text-[#6B7280]">
                            {m.depart && `· ${heureCourte(m.depart)} `}· {pluriel(m.lieux.length, "lieu", "lieux")}
                          </span>
                        </span>
                        <span className="line-clamp-2 text-[13px] text-[#6B7280]">{lieuxCourts(m.lieux)}</span>
                        {m.change && <span className="text-[12.5px] font-bold text-or-fonce">Lieux changés ce soir</span>}
                        {m.source === "annonce" && <span className="text-[12.5px] text-[#8A90A0]">Annoncé dans le fil, pas inscrit</span>}
                      </span>
                      <ChevronRight className="mt-1 h-4 w-4 flex-shrink-0 text-[#B0B5C0]" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={`${CADRE} px-4 py-4 text-[14.5px] leading-snug text-[#4B5263]`}>
                <p className="font-bold text-nuit">Les trajets s’affichent ici tout seuls.</p>
                <p className="mt-1">
                  Chaque équipe inscrit une fois sa maraude, ses jours et les trajets de ses groupes. Ensuite, chaque soir où elle sort, ses trajets
                  apparaissent sur la carte.
                </p>
              </div>
            )}
            {maraudes.length > 0 && (sansPassage.length > 0 || plusieurs.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {sansPassage.length > 0 && (
                  <span className={`${CHIP} bg-[#FDECEA] text-[#B4232B]`}>
                    <MapPin className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                    Personne : {sansPassage.map((l) => l.court).join(", ")}
                  </span>
                )}
                {plusieurs.length > 0 && (
                  <span className={`${CHIP} bg-[#EEF2F8] text-nuit`}>
                    Plusieurs maraudes : {plusieurs.map((l) => `${l.court} ×${passages[l.id].length}`).join(", ")}
                  </span>
                )}
              </div>
            )}
            {annulees.length > 0 && (
              <p className="px-1 text-[13.5px] text-[#6B7280]">
                Pas de maraude ce soir : <strong className="text-nuit">{annulees.map((m) => m.nom).join(", ")}</strong>
              </p>
            )}
            {sansTrajet.length > 0 && (
              <div className={`${CADRE} px-3.5 py-3`}>
                <p className={PETIT_TITRE}>Au programme ce soir, sans trajet inscrit</p>
                <ul className="mt-1.5 flex flex-col gap-1">
                  {sansTrajet.map((t) => (
                    <li key={t.id} className="flex items-center gap-2 text-[14px]">
                      <span className="w-14 flex-shrink-0 font-bold text-[#6B7280]">{t.heure}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold text-nuit">{t.association || t.nom}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setVue({
                            sorte: "formulaire",
                            mode: "ajouter",
                            nom: t.association || t.nom,
                          })
                        }
                        className="flex-shrink-0 text-[13.5px] font-bold text-[#2F6FC0] hover:underline"
                      >
                        Inscrire
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        <Link href="/coordination/samu-social" className={`flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-[#F8F9FA] ${CADRE}`}>
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-nuit text-or">
            <Send className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-nuit">Signaler une situation inquiétante</span>
            <span className="block text-[13px] leading-snug text-[#6B7280]">Quand appeler, quand écrire</span>
          </span>
          <ChevronRight className="h-5 w-5 flex-shrink-0 text-[#B0B5C0]" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

// ── Fiche d'une maraude (touchée sur la carte ou dans la liste) ──────────────

function EnTeteFiche({ titre, couleur, onFermer, children }: { titre: string; couleur?: string; onFermer: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      {couleur && <span className="mt-1.5 h-3 w-3 flex-shrink-0 rounded-full" style={{ background: couleur }} aria-hidden />}
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-extrabold leading-tight text-nuit">{titre}</h3>
        {children}
      </div>
      <button
        type="button"
        onClick={onFermer}
        className="-mr-1.5 -mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F1F2F4]"
        aria-label="Fermer"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>
    </div>
  );
}

function FicheMaraude({
  m,
  passages,
  sansPassage,
  mienne,
  onFermer,
  onEcrire,
  onPasser,
  onChanger,
  onMaraude,
}: {
  m: MaraudeDuSoir;
  passages: Record<string, MaraudeDuSoir[]>;
  sansPassage: string[];
  mienne: boolean;
  onFermer: () => void;
  onEcrire: () => void;
  onPasser: (lieu: string) => void;
  onChanger: (mode: "soir" | "toujours") => void;
  onMaraude: (id: string) => void;
}) {
  const details = [
    m.inscrite ? libelleJours(m.inscrite) : "Annoncée ce soir",
    m.depart && `départ ${heureCourte(m.depart)}${m.fin ? `, fin ${heureCourte(m.fin)}` : ""}`,
    m.rendezVous && `rendez-vous ${m.rendezVous}`,
  ].filter(Boolean);
  const aCouvrir = sansPassage[0];
  return (
    <section className={`${CADRE} px-4 pb-4 pt-3.5`} aria-label={m.nom}>
      <EnTeteFiche titre={m.nom} couleur={m.couleur} onFermer={onFermer}>
        <p className="mt-0.5 text-[13px] leading-snug text-[#6B7280]">{details.join(" · ")}</p>
        {m.change && <p className="mt-0.5 text-[13px] font-bold text-or-fonce">Lieux changés pour ce soir</p>}
      </EnTeteFiche>
      <p className="mt-3 text-[12.5px] font-bold uppercase tracking-[0.08em]" style={{ color: m.couleur }}>
        {pluriel(m.lieux.length, "lieu couvert", "lieux couverts")}
      </p>
      <ul className="mt-1 flex flex-col">
        {m.lieux.map((l) => {
          const autres = (passages[l] ?? []).filter((x) => x.id !== m.id);
          return (
            <li key={l} className="flex items-center gap-3 py-1">
              <span className="h-3.5 w-3.5 flex-shrink-0 rounded-full" style={{ background: m.couleur }} aria-hidden />
              <span className="min-w-0 flex-1 text-[14.5px] font-semibold text-nuit">{LIEU[l]?.nom ?? l}</span>
              {autres.slice(0, 1).map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => onMaraude(x.id)}
                  className={`${CHIP} flex-shrink-0 bg-[#EEF2F8] py-0.5 text-[11.5px] text-nuit`}
                >
                  aussi {x.nom.length > 16 ? `${x.nom.slice(0, 15)}…` : x.nom}
                </button>
              ))}
            </li>
          );
        })}
      </ul>
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEcrire}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-bold text-nuit ring-1 ring-[#DADDE3] hover:bg-[#F6F7F9]"
        >
          <Send className="h-4 w-4" aria-hidden /> Écrire à l’équipe
        </button>
        {aCouvrir && m.inscrite ? (
          <button
            type="button"
            onClick={() => onPasser(aCouvrir)}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-[14.5px] font-bold text-nuit ring-1 ring-[#DADDE3] hover:bg-[#F6F7F9]"
          >
            <span className="truncate">Je passe à {LIEU[aCouvrir].court}</span>
          </button>
        ) : (
          <span />
        )}
      </div>
      {m.inscrite && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChanger("soir")}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#F1F2F4] text-[14px] font-bold text-nuit hover:bg-[#E9EBEE]"
          >
            <Pencil className="h-4 w-4" aria-hidden /> Changer ce soir
          </button>
          <button
            type="button"
            onClick={() => onChanger("toujours")}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#F1F2F4] text-[14px] font-bold text-nuit hover:bg-[#E9EBEE]"
          >
            <Repeat className="h-4 w-4" aria-hidden /> Modifier l’habitude
          </button>
        </div>
      )}
      {m.inscrite && !mienne && (
        <p className="mt-2 text-[12.5px] text-[#8A90A0]">
          Inscrite par {m.inscrite.par}
          {m.inscrite.majLe ? ", mise à jour depuis" : ""}.
        </p>
      )}
    </section>
  );
}

function FicheLieu({
  id,
  passages,
  aMaMaraude,
  onFermer,
  onMaraude,
  onPasser,
}: {
  id: string;
  passages: MaraudeDuSoir[];
  aMaMaraude: boolean;
  onFermer: () => void;
  onMaraude: (id: string) => void;
  onPasser: () => void;
}) {
  const l = LIEU[id];
  return (
    <section className={`${CADRE} px-4 pb-4 pt-3.5`} aria-label={l.nom}>
      <EnTeteFiche titre={l.nom} onFermer={onFermer}>
        <p className={`mt-0.5 text-[13.5px] font-bold ${passages.length ? "text-[#2E7A4E]" : "text-[#B4232B]"}`}>
          {passages.length ? `${pluriel(passages.length, "maraude")} y passe${passages.length > 1 ? "nt" : ""} ce soir` : "Personne n’y passe ce soir"}
        </p>
      </EnTeteFiche>
      {passages.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {passages.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onMaraude(m.id)}
                className="flex w-full items-center gap-2.5 rounded-xl px-1 py-1.5 text-left hover:bg-[#F6F7F9]"
              >
                <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: m.couleur }} aria-hidden />
                <span className="min-w-0 flex-1 text-[15px] font-semibold text-nuit">
                  {m.nom}
                  {m.depart && <span className="font-normal text-[#6B7280]"> · départ {heureCourte(m.depart)}</span>}
                </span>
                <ChevronRight className="h-4 w-4 text-[#B0B5C0]" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPasser}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-nuit text-[14.5px] font-bold text-white hover:bg-nuit-claire"
        >
          <Check className="h-4 w-4 text-or" aria-hidden /> {aMaMaraude ? "On y passe ce soir" : "J’y passe ce soir"}
        </button>
        <a
          href={lienItineraire(l.lat, l.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-bold text-nuit ring-1 ring-[#DADDE3] hover:bg-[#F6F7F9]"
        >
          <Navigation className="h-4 w-4" aria-hidden /> Y aller
        </a>
      </div>
    </section>
  );
}

function ChoisirMaraude({ maraudes, onChoisir, onFermer }: { maraudes: MaraudeInscrite[]; onChoisir: (m: MaraudeInscrite) => void; onFermer: () => void }) {
  return (
    <section className={`${CADRE} px-4 pb-3 pt-3.5`} aria-label="Quelle maraude change ce soir ?">
      <EnTeteFiche titre="Quelle maraude change ce soir ?" onFermer={onFermer} />
      <ul className="mt-2 flex flex-col">
        {maraudes.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => onChoisir(m)} className="flex w-full items-center gap-2.5 rounded-xl px-1 py-2.5 text-left hover:bg-[#F6F7F9]">
              <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: m.couleur }} aria-hidden />
              <span className="min-w-0 flex-1 text-[15.5px] font-semibold text-nuit">{m.nom}</span>
              <ChevronRight className="h-4 w-4 text-[#B0B5C0]" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Ajouter ma maraude / changer ce soir ─────────────────────────────────────

function FormulaireMaraude({
  mode,
  maraude,
  lieuxInitiaux,
  nomInitial,
  lieuxDuSoir,
  profil,
  onProfil,
  onFermer,
  onEnregistre,
}: {
  mode: "ajouter" | "toujours" | "soir";
  maraude?: MaraudeInscrite;
  lieuxInitiaux?: string[];
  nomInitial?: string;
  /** Ce soir : les lieux tels qu'ils sont déjà (habituels ou déjà changés). */
  lieuxDuSoir?: string[];
  profil: Profil | null;
  onProfil: (p: Profil) => void;
  onFermer: () => void;
  onEnregistre: (m: MaraudeInscrite) => void;
}) {
  const soir = mode === "soir";
  const aujourdhui = soiree().jour;
  const [nom, setNom] = useState(maraude?.nom ?? nomInitial ?? "");
  const [jours, setJours] = useState<number[]>(maraude ? maraude.jours : [aujourdhui]);
  const [uneFois, setUneFois] = useState(maraude ? !maraude.jours.length : false);
  const changementDuSoir = maraude?.changements?.[soiree().date];
  const [depart, setDepart] = useState(changementDuSoir?.depart ?? maraude?.depart ?? "20:00");
  const [fin, setFin] = useState(maraude?.fin ?? "");
  const [rendezVous, setRendezVous] = useState(maraude?.rendezVous ?? "");
  const [lieux, setLieux] = useState<string[]>([...(lieuxInitiaux ?? (soir ? lieuxDuSoir : undefined) ?? maraude?.lieux ?? [])]);
  const [prenom, setPrenom] = useState(profil?.auteur ?? "");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const toucherLieu = (id: string) => setLieux((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const choix: ChoixLieux = { lieux, onLieu: toucherLieu };

  const envoyer = async (corpsSup: Record<string, unknown> = {}) => {
    setErreur(null);
    const par = prenom.trim();
    if (par.length < 2) return setErreur("Indiquez votre prénom.");
    if (!corpsSup.annulee && !corpsSup.portee && !lieux.length) return setErreur("Choisissez au moins un lieu couvert.");
    setEnvoi(true);
    const corps =
      corpsSup.portee === "retirer"
        ? { id: maraude!.id, portee: "retirer", par }
        : mode === "ajouter"
          ? {
              nom,
              jours: uneFois ? [] : jours,
              uneFois,
              depart,
              fin,
              rendezVous,
              lieux,
              par,
              site: "",
            }
          : mode === "toujours"
            ? {
                id: maraude!.id,
                portee: "toujours",
                nom,
                jours: uneFois ? [] : jours,
                depart,
                fin,
                rendezVous,
                lieux,
                par,
              }
            : {
                id: maraude!.id,
                portee: "soir",
                lieux,
                depart,
                par,
                ...corpsSup,
              };
    const r = await requete<{ maraude?: MaraudeInscrite }>("/api/maraudes-inscrites", { methode: mode === "ajouter" ? "POST" : "PATCH", corps });
    setEnvoi(false);
    if (!r.ok || !r.donnees?.maraude) return setErreur(r.erreur ?? "L’enregistrement a échoué.");
    if (!profil || profil.auteur !== par)
      onProfil({
        auteur: par,
        role: profil?.role ?? "benevole",
        organisation: profil?.organisation ?? (mode === "ajouter" ? nom : undefined),
      });
    onEnregistre(r.donnees.maraude);
  };

  const titre = mode === "ajouter" ? "Ajouter ma maraude" : soir ? `Ce soir · ${maraude?.nom}` : `Modifier · ${maraude?.nom}`;

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4 pb-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onFermer}
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-nuit hover:bg-[#EEF0F3]"
          aria-label="Retour"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-[18px] font-extrabold text-nuit">{titre}</h2>
      </div>

      {!soir && (
        <>
          <label className="flex flex-col gap-1">
            <span className={PETIT_TITRE}>Maraude</span>
            <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60} placeholder="Nom de l’association ou de l’équipe" className={CHAMP} />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className={PETIT_TITRE}>Quand</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {JOURS_COURTS.map((j, i) => {
                const pris = !uneFois && jours.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={pris}
                    aria-label={JOURS_LONGS[i]}
                    onClick={() => {
                      setUneFois(false);
                      setJours((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]));
                    }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-[14.5px] font-bold ${pris ? "bg-nuit text-white" : "bg-white text-[#6B7280] ring-1 ring-[#DADDE3]"}`}
                  >
                    {j}
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={uneFois}
                onClick={() => setUneFois((u) => !u)}
                className={`h-10 rounded-full px-3.5 text-[14px] font-bold ${uneFois ? "bg-nuit text-white" : "bg-white text-[#6B7280] ring-1 ring-[#DADDE3]"}`}
              >
                Juste ce soir
              </button>
            </div>
          </div>
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className={PETIT_TITRE}>Départ</span>
          <span className="relative">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" aria-hidden />
            <input type="time" value={depart} onChange={(e) => setDepart(e.target.value)} className={`${CHAMP} pl-9`} />
          </span>
        </label>
        {!soir && (
          <label className="flex flex-col gap-1">
            <span className={PETIT_TITRE}>Fin (facultatif)</span>
            <input type="time" value={fin} onChange={(e) => setFin(e.target.value)} className={CHAMP} />
          </label>
        )}
      </div>
      {!soir && (
        <label className="flex flex-col gap-1">
          <span className={PETIT_TITRE}>Rendez-vous (facultatif)</span>
          <input
            value={rendezVous}
            onChange={(e) => setRendezVous(e.target.value)}
            maxLength={80}
            list="lieux-rendez-vous"
            placeholder="Métro Saint-Paul, parvis…"
            className={CHAMP}
          />
          <datalist id="lieux-rendez-vous">
            {LIEUX_CLES.map((l) => (
              <option key={l.id} value={l.nom} />
            ))}
          </datalist>
        </label>
      )}

      <div className="flex flex-col gap-2">
        <span className={PETIT_TITRE}>{soir ? "Les lieux couverts ce soir" : "Lieux couverts d’habitude"}</span>
        <p className="text-[13px] leading-snug text-[#6B7280]">Tous vos groupes ensemble : touchez les lieux sur la carte ou dans la liste.</p>
        <div className={`overflow-hidden ${CADRE}`}>
          <CarteLieux maraudes={[]} passages={{}} choix={choix} className="h-[min(44svh,380px)]" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LIEUX_CLES.map((l) => {
            const pris = lieux.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                aria-pressed={pris}
                onClick={() => toucherLieu(l.id)}
                className={`${CHIP} h-9 ${pris ? "bg-nuit text-white" : "bg-white text-nuit ring-1 ring-[#DADDE3]"}`}
              >
                {pris && <Check className="h-3.5 w-3.5 text-or" aria-hidden />}
                {l.court}
              </button>
            );
          })}
        </div>
      </div>

      {!profil?.auteur && (
        <label className="flex flex-col gap-1">
          <span className={PETIT_TITRE}>Votre prénom</span>
          <input value={prenom} onChange={(e) => setPrenom(e.target.value)} maxLength={40} autoComplete="given-name" className={CHAMP} />
        </label>
      )}

      {!soir && (
        <p className="flex items-start gap-2 rounded-xl bg-[#EEF2F8] px-3 py-2.5 text-[13.5px] leading-snug text-nuit">
          <Repeat className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
          {uneFois || !jours.length
            ? "Vos lieux s’affichent ce soir seulement."
            : `${libelleJours({ jours })}, vos lieux s’affichent tout seuls sur la carte. Le jour même, vous pouvez changer vos lieux ou dire « pas de maraude ce soir ».`}
        </p>
      )}
      {erreur && (
        <p role="alert" className="text-[14px] font-semibold text-coeur-fonce">
          {erreur}
        </p>
      )}
      <button
        type="button"
        disabled={envoi}
        onClick={() => void envoyer()}
        className="flex h-12 items-center justify-center rounded-xl bg-or text-[16px] font-bold text-nuit transition-colors hover:bg-or-vif disabled:opacity-60"
      >
        {mode === "ajouter" ? "Enregistrer ma maraude" : soir ? "Enregistrer pour ce soir" : "Enregistrer"}
      </button>
      {soir && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={envoi}
            onClick={() => void envoyer({ annulee: true })}
            className="flex h-11 items-center justify-center rounded-xl text-[14.5px] font-bold text-[#B4232B] ring-1 ring-[#F0D0CC] hover:bg-[#FFF4F2]"
          >
            Pas de maraude ce soir
          </button>
          <button
            type="button"
            disabled={envoi || !changementDuSoir}
            onClick={() => void envoyer({ portee: "retablir" })}
            className="flex h-11 items-center justify-center rounded-xl text-[14.5px] font-bold text-nuit ring-1 ring-[#DADDE3] hover:bg-[#F6F7F9] disabled:opacity-40"
          >
            Comme d’habitude
          </button>
        </div>
      )}
      {mode === "toujours" && (
        <button
          type="button"
          disabled={envoi}
          onClick={() => {
            if (window.confirm("Retirer cette maraude ? Ses trajets ne s’afficheront plus.")) void envoyer({ portee: "retirer" });
          }}
          className="text-[14px] font-bold text-[#B4232B] hover:underline"
        >
          Retirer cette maraude
        </button>
      )}
      <p className="text-center text-[12.5px] text-[#8A90A0]">
        <HandHelping className="mr-1 inline h-3.5 w-3.5" aria-hidden />
        Les lieux où l’équipe passe, pas sa position : personne n’est suivi.
      </p>
    </div>
  );
}
