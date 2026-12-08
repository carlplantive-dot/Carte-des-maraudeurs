"use client";

import { useEffect } from "react";
import { Check, HandHelping, Info, Lock, Package, Route, TriangleAlert, type LucideIcon } from "lucide-react";
import { TYPES_BESOIN } from "@/data/besoins";
import { ORDRE_TYPES, TYPES_MESSAGE } from "@/data/coordination";
import { EtatSuivi, Message, SignalementEquipes, TypeMessage } from "@/types/communaute";

/**
 * Coordination solidaire : les pièces partagées (types de messages, onglets,
 * « À suivre », choix du type dans le fil).
 */

export const ICONE_TYPE: Record<TypeMessage, LucideIcon> = {
  trajet: Route,
  distribuer: Package,
  besoin: HandHelping,
  urgence: TriangleAlert,
  info: Info,
};

const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export function heureDe(iso: string): string {
  return formatHeure.format(new Date(iso));
}

/** « il y a 4 min », « il y a 2 h », « il y a 3 j » */
export function depuis(iso: string, maintenant: number | null): string {
  if (!maintenant) return heureDe(iso);
  const min = Math.max(0, Math.round((maintenant - Date.parse(iso)) / 60_000));
  if (min < 1) return "à l’instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 24 * 60) return `il y a ${Math.floor(min / 60)} h`;
  return `il y a ${Math.floor(min / (24 * 60))} j`;
}

export function EtiquetteType({ type, petite }: { type: TypeMessage; petite?: boolean }) {
  const d = TYPES_MESSAGE[type];
  const Icone = ICONE_TYPE[type];
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-bold ${petite ? "h-[22px] px-2 text-[12px]" : "h-6 px-2.5 text-[13px]"}`}
      style={{ color: d.couleur, background: d.fond }}
    >
      <Icone className={petite ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2.4} aria-hidden />
      {d.libelle}
    </span>
  );
}

/** Dans le fil, sous un don, un besoin ou une urgence : qui s'en occupe, et les boutons pour s'en charger. */
export function SuiviActions({ message, onEtat, enCours }: { message: Message; onEtat: (m: Message, etat: EtatSuivi) => void; enCours?: boolean }) {
  if (!message.type || !message.suivi) return null;
  const d = TYPES_MESSAGE[message.type];
  const { etat, par } = message.suivi;
  if (etat === "regle") {
    return (
      <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-bold text-sauge-fonce">
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
        Réglé{par ? ` par ${par}` : ""}
        <button type="button" disabled={enCours} onClick={() => onEtat(message, "ouvert")} className="ml-1 font-semibold text-encre-pale underline-offset-2 hover:underline">
          Rouvrir
        </button>
      </p>
    );
  }
  const urgence = message.type === "urgence";
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2">
      {etat === "pris" && par ? (
        <span className="inline-flex h-[30px] items-center rounded-full bg-sauge-pale px-3 text-[13px] font-bold text-sauge-fonce">{d.pris?.(par)}</span>
      ) : (
        <button
          type="button"
          disabled={enCours}
          onClick={() => onEtat(message, "pris")}
          className={`inline-flex h-[30px] items-center rounded-full px-3.5 text-[13.5px] font-bold transition-colors disabled:opacity-60 ${
            urgence ? "bg-coeur text-white hover:bg-coeur-fonce" : "bg-nuit text-white hover:bg-nuit-claire"
          }`}
        >
          {d.prendre}
        </button>
      )}
      <button
        type="button"
        disabled={enCours}
        onClick={() => onEtat(message, "regle")}
        className="inline-flex h-[30px] items-center gap-1 rounded-full border border-sable-fonce bg-papier px-3 text-[13.5px] font-bold text-encre transition-colors hover:border-sauge disabled:opacity-60"
      >
        <Check className="h-3.5 w-3.5 text-sauge" strokeWidth={2.6} aria-hidden />
        Réglé
      </button>
    </div>
  );
}

// ── Les onglets ──────────────────────────────────────────────────────────────

export type Onglet = "soir" | "fil";

function Pastille({ n, libelle, classes }: { n: number; libelle: string; classes: string }) {
  if (n <= 0) return null;
  return (
    <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-sans text-[12px] font-bold ${classes}`}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> {libelle}</span>
    </span>
  );
}

/** « Le quartier » et « Fil » : sur téléphone dans le prolongement de la barre bleu nuit. */
export function OngletsCoordination({
  onglet,
  onOnglet,
  nbUrgences,
  nbNouveaux,
  verrouille,
}: {
  onglet: Onglet;
  onOnglet: (o: Onglet) => void;
  nbUrgences: number;
  /** Les messages arrivés depuis la dernière visite du fil. */
  nbNouveaux: number;
  verrouille: boolean;
}) {
  const bouton = (id: Onglet, libelle: string, extra?: React.ReactNode) => {
    const actif = onglet === id;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={actif}
        onClick={() => onOnglet(id)}
        className={`flex h-full flex-1 items-center justify-center gap-1.5 border-b-[3px] font-display text-[15px] font-bold transition-colors lg:h-10 lg:rounded-[11px] lg:border-b-0 lg:text-[15.5px] ${
          actif
            ? "border-or text-white lg:bg-papier lg:text-encre lg:shadow-[0_1px_3px_rgb(0_0_0/0.1)]"
            : "border-transparent text-nuit-texte hover:text-white lg:text-encre-douce lg:hover:text-encre"
        }`}
      >
        {libelle}
        {extra}
      </button>
    );
  };
  return (
    <div className="flex-shrink-0 bg-nuit lg:border-b lg:border-sable lg:bg-papier lg:px-6 lg:py-2.5">
      <div className="mx-auto flex lg:max-w-[1120px] lg:items-center lg:gap-4">
        <p className="hidden min-w-0 flex-1 items-center gap-3 lg:flex" aria-hidden>
          <span className="font-display text-[24px] font-extrabold leading-tight text-encre">Coordination solidaire</span>
          <span className="flex items-center gap-1.5 text-[14px] font-semibold text-encre-douce">
            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#3FAE6A]" />
            En direct · les maraudes du quartier
          </span>
        </p>
        <div role="tablist" aria-label="Coordination solidaire" className="flex h-10 w-full lg:h-auto lg:w-[360px] lg:flex-shrink-0 lg:rounded-[14px] lg:bg-creme-fonce lg:p-[3px]">
          {bouton("soir", "Le quartier", <Pastille n={nbUrgences} libelle={nbUrgences > 1 ? "urgences" : "urgence"} classes="bg-coeur text-white" />)}
          {bouton(
            "fil",
            "Fil",
            verrouille ? (
              <Lock className="h-4 w-4" aria-label="réservé aux équipes" />
            ) : (
              <Pastille n={nbNouveaux} libelle={nbNouveaux > 1 ? "nouveaux messages" : "nouveau message"} classes="bg-or text-nuit" />
            )
          )}
        </div>
      </div>
    </div>
  );
}

/** Une urgence pas encore prise, rappelée au-dessus du fil. */
export function BandeauUrgence({ message, maintenant, onVoir }: { message: Message; maintenant: number | null; onVoir: () => void }) {
  return (
    <div className="flex-shrink-0 px-3 pt-3 lg:px-6">
      <button
        type="button"
        onClick={onVoir}
        className="mx-auto flex w-full max-w-[760px] items-center gap-2.5 rounded-2xl border border-coeur-bord bg-[#FFF4F2] px-3 py-2.5 text-left"
      >
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[10px] bg-coeur-pale">
          <TriangleAlert className="h-[17px] w-[17px] text-coeur" strokeWidth={2.3} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-coeur-fonce">Urgence · {depuis(message.creeLe, maintenant)}</span>
          <span className="truncate text-[14.5px] text-encre">{message.texte}</span>
        </span>
        <span className="flex-shrink-0 text-[13.5px] font-bold text-coeur">Voir</span>
      </button>
    </div>
  );
}

// ── À suivre ─────────────────────────────────────────────────────────────────

/** Ce qui attend une équipe : un message (don, besoin, urgence) ou le signalement d'un passant. */
export type ElementSuivi = { sorte: "message"; message: Message } | { sorte: "signalement"; signalement: SignalementEquipes };

export const cleSuivi = (e: ElementSuivi) => (e.sorte === "message" ? e.message.id : e.signalement.id);

function BoutonSuivi({ libelle, fort, rouge, disabled, onClick }: { libelle: React.ReactNode; fort?: boolean; rouge?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-[42px] flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 font-display text-[14px] font-bold transition-colors disabled:opacity-60 ${
        rouge
          ? "bg-coeur text-white hover:bg-coeur-fonce"
          : fort
            ? "border-[1.5px] border-nuit bg-papier text-nuit hover:bg-creme"
            : "border-[1.5px] border-sable-fonce bg-papier text-encre hover:border-sauge"
      }`}
    >
      {libelle}
    </button>
  );
}

const REGLE = (
  <>
    <Check className="h-4 w-4 text-sauge" strokeWidth={2.6} aria-hidden />
    Réglé
  </>
);

function LigneMessage({ m, maintenant, onEtat, enCours }: { m: Message; maintenant: number | null; onEtat: (m: Message, etat: EtatSuivi) => void; enCours: boolean }) {
  const d = TYPES_MESSAGE[m.type!];
  const urgence = m.type === "urgence";
  const pris = m.suivi?.etat === "pris";
  return (
    <li className={`flex items-start gap-3 border-t border-sable px-3 py-2.5 first:border-t-0 ${urgence ? "bg-[#FFF4F2]" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-snug text-encre-douce">
          <EtiquetteType type={m.type!} petite />
          <span>
            {m.auteur}
            {m.organisation && `, ${m.organisation}`} · {depuis(m.creeLe, maintenant)}
          </span>
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-[15.5px] font-bold leading-snug text-encre">{m.texte}</p>
        {pris && m.suivi?.par && (
          <p className="mt-1 flex items-center gap-1 text-[13.5px] font-bold text-sauge-fonce">
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
            {d.pris?.(m.suivi.par)}
          </p>
        )}
      </div>
      {pris ? (
        <BoutonSuivi libelle={REGLE} disabled={enCours} onClick={() => onEtat(m, "regle")} />
      ) : (
        <BoutonSuivi libelle={d.prendre} fort rouge={urgence} disabled={enCours} onClick={() => onEtat(m, "pris")} />
      )}
    </li>
  );
}

function LigneSignalement({
  s,
  maintenant,
  onSignalement,
  enCours,
}: {
  s: SignalementEquipes;
  maintenant: number | null;
  onSignalement: (s: SignalementEquipes, action: "prendre" | "resoudre") => void;
  enCours: boolean;
}) {
  const pris = s.statut === "pris-en-charge";
  const details = [s.types.map((t) => TYPES_BESOIN[t]?.libelle ?? t).join(" · "), s.personnes && s.personnes > 1 ? `${s.personnes} personnes` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="flex items-start gap-3 border-t border-sable px-3 py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-snug text-encre-douce">
          <span className="inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full bg-[#EFE9F6] px-2 text-[12px] font-bold text-[#5F4683]">
            <HandHelping className="h-3 w-3" strokeWidth={2.4} aria-hidden />
            Personne à aider
          </span>
          <span>
            {s.pourQui === "moi" ? "demande de la personne" : "signalé par un passant"} · {depuis(s.creeLe, maintenant)}
            {s.urgence === "aujourdhui" && <strong className="font-bold text-or-fonce"> · aujourd’hui</strong>}
          </span>
        </p>
        <p className="mt-1 break-words text-[15.5px] font-bold leading-snug text-encre">{s.lieu}</p>
        {s.description && <p className="mt-0.5 whitespace-pre-wrap break-words text-[14.5px] leading-snug text-encre">{s.description}</p>}
        {details && <p className="mt-0.5 text-[13.5px] leading-snug text-encre-douce">{details}</p>}
        {pris && s.priseEnChargePar && (
          <p className="mt-1 flex items-center gap-1 text-[13.5px] font-bold text-sauge-fonce">
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
            {s.priseEnChargePar} y va
          </p>
        )}
      </div>
      {pris ? (
        <BoutonSuivi libelle={REGLE} disabled={enCours} onClick={() => onSignalement(s, "resoudre")} />
      ) : (
        <BoutonSuivi libelle="J’y vais" fort disabled={enCours} onClick={() => onSignalement(s, "prendre")} />
      )}
    </li>
  );
}

/** « À suivre » : chaque élément avec un seul gros bouton (s'en charger, puis « Réglé »). */
export function ListeASuivre({
  elements,
  maintenant,
  onEtat,
  onSignalement,
  enCours,
}: {
  elements: ElementSuivi[];
  maintenant: number | null;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onSignalement: (s: SignalementEquipes, action: "prendre" | "resoudre") => void;
  enCours: string | null;
}) {
  const urgences = elements.every((e) => e.sorte === "message" && e.message.type === "urgence");
  return (
    <ul className={`overflow-hidden rounded-2xl border bg-papier ${urgences ? "border-coeur-bord" : "border-sable"}`}>
      {elements.map((e) =>
        e.sorte === "message" ? (
          <LigneMessage key={e.message.id} m={e.message} maintenant={maintenant} onEtat={onEtat} enCours={enCours === e.message.id} />
        ) : (
          <LigneSignalement key={e.signalement.id} s={e.signalement} maintenant={maintenant} onSignalement={onSignalement} enCours={enCours === e.signalement.id} />
        )
      )}
    </ul>
  );
}

// ── Le type d'un message, derrière « + » ─────────────────────────────────────

const AIDE_TYPE: Record<TypeMessage, string> = {
  trajet: "Ouvre « Je pars en maraude »",
  distribuer: "Ce que vous avez en trop",
  besoin: "Ce qui manque, et où",
  urgence: "Après avoir appelé les secours",
  info: "Lieu fermé, rendez-vous…",
};

export function MenuTypes({ onChoisir, onFermer }: { onChoisir: (t: TypeMessage) => void; onFermer: () => void }) {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [onFermer]);
  return (
    <>
      <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Fermer le menu" tabIndex={-1} onClick={onFermer} />
      <div role="menu" aria-label="Type de message" className="absolute bottom-full left-0 z-20 mb-2 w-[min(290px,calc(100vw-24px))] rounded-2xl border border-sable bg-papier p-1.5 shadow-[0_14px_36px_-12px_rgb(21_32_59/0.4)]">
        <p className="px-2.5 pb-1 pt-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-encre-douce">Type de message</p>
        {ORDRE_TYPES.map((t) => {
          const d = TYPES_MESSAGE[t];
          const Icone = ICONE_TYPE[t];
          return (
            <button
              key={t}
              type="button"
              role="menuitem"
              onClick={() => onChoisir(t)}
              className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left hover:bg-creme"
            >
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px]" style={{ color: d.couleur, background: d.fond }}>
                <Icone className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[15.5px] font-bold leading-tight text-encre">{d.libelle}</span>
                <span className="text-[13px] leading-snug text-encre-douce">{AIDE_TYPE[t]}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
