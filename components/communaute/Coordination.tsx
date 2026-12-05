"use client";

import { Check, ChevronDown, HandHelping, Info, Package, Route, TriangleAlert, type LucideIcon } from "lucide-react";
import { ORDRE_TYPES, TYPES_MESSAGE } from "@/data/coordination";
import { EtatSuivi, Message, TypeMessage } from "@/types/communaute";

/**
 * Canal Maraudes : les pièces de la coordination en direct (types de messages,
 * « À suivre », équipes du soir).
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

/** « il y a 4 min », « il y a 2 h » */
export function depuis(iso: string, maintenant: number | null): string {
  if (!maintenant) return heureDe(iso);
  const min = Math.max(0, Math.round((maintenant - Date.parse(iso)) / 60_000));
  if (min < 1) return "à l’instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 24 * 60) return `il y a ${Math.floor(min / 60)} h`;
  return heureDe(iso);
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

/** Sous un don, un besoin ou une urgence : qui s'en occupe, et les boutons pour s'en charger. */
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

export type Onglet = "soir" | "fil";

function Pastille({ n, libelle, couleur }: { n: number; libelle: string; couleur: string }) {
  if (n <= 0) return null;
  return (
    <span className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-sans text-[11.5px] font-bold text-white ${couleur}`}>
      {n}
      <span className="sr-only"> {libelle}</span>
    </span>
  );
}

export function OngletsCoordination({
  onglet,
  onOnglet,
  nbUrgences,
  nbSuivre,
}: {
  onglet: Onglet;
  onOnglet: (o: Onglet) => void;
  nbUrgences: number;
  nbSuivre: number;
}) {
  const bouton = (id: Onglet, libelle: string, compte?: React.ReactNode) => {
    const actif = onglet === id;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={actif}
        onClick={() => onOnglet(id)}
        className={`flex h-10 items-center justify-center gap-1.5 rounded-[11px] font-display text-[15.5px] font-bold transition-colors ${
          actif ? "bg-papier text-encre shadow-[0_1px_3px_rgb(0_0_0/0.1)]" : "text-encre-douce hover:text-encre"
        }`}
      >
        {libelle}
        {compte}
      </button>
    );
  };
  return (
    <div className="flex-shrink-0 border-b border-sable bg-papier px-3 py-2 lg:px-6">
      <div role="tablist" aria-label="Coordination solidaire" className="mx-auto grid max-w-[520px] grid-cols-2 rounded-[14px] bg-creme-fonce p-[3px]">
        {bouton("soir", "Ce soir", <Pastille n={nbUrgences} libelle={nbUrgences > 1 ? "urgences" : "urgence"} couleur="bg-coeur" />)}
        {bouton("fil", "Fil des maraudeurs", <Pastille n={nbSuivre} libelle="à suivre" couleur="bg-or-sombre" />)}
      </div>
    </div>
  );
}

/** En haut du fil : les dons et besoins pas encore réglés, repliés. */
export function ASuivreReplie({
  messages,
  maintenant,
  onEtat,
  enCours,
}: {
  messages: Message[];
  maintenant: number | null;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  enCours: string | null;
}) {
  return (
    <div className="flex-shrink-0 px-3 pt-3 lg:px-6">
      <details className="group mx-auto max-w-[760px] rounded-2xl border border-or-clair bg-or-pale">
        <summary className="flex cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-or-sombre px-1.5 text-[13px] font-bold text-white">{messages.length}</span>
          <span className="min-w-0 flex-1 text-[14.5px] font-bold text-encre">À suivre : {messages.length > 1 ? "besoins et dons pas encore réglés" : "pas encore réglé"}</span>
          <ChevronDown className="h-[18px] w-[18px] flex-shrink-0 text-encre-douce transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="max-h-[45dvh] overflow-y-auto border-t border-or-clair px-2.5 py-2.5">
          <ListeASuivre messages={messages} maintenant={maintenant} onEtat={onEtat} enCours={enCours} />
        </div>
      </details>
    </div>
  );
}

/** Une urgence pas encore réglée, rappelée au-dessus du fil. */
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

/** L'onglet « À suivre » : chaque don, besoin ou urgence avec ses boutons. */
export function ListeASuivre({
  messages,
  maintenant,
  onEtat,
  enCours,
}: {
  messages: Message[];
  maintenant: number | null;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  enCours: string | null;
}) {
  if (messages.length === 0) {
    return (
      <p className="mx-auto w-full max-w-[760px] px-4 py-6 text-center text-[15px] leading-relaxed text-encre-douce">
        Rien à suivre pour l’instant. Les dons, besoins et urgences signalés restent ici jusqu’à « Réglé ».
      </p>
    );
  }
  return (
    <ul className="mx-auto flex w-full max-w-[760px] flex-col gap-2.5">
      {messages.map((m) => {
        const urgence = m.type === "urgence";
        return (
          <li
            key={m.id}
            className={`rounded-2xl border bg-papier px-3.5 py-3 ${urgence ? "border-coeur-bord" : "border-sable"}`}
            style={{ borderLeftWidth: 4, borderLeftColor: TYPES_MESSAGE[m.type!].couleur }}
          >
            <div className="flex items-center gap-2">
              <EtiquetteType type={m.type!} petite />
              <span className="min-w-0 flex-1 truncate text-[12.5px] text-encre-douce">
                {depuis(m.creeLe, maintenant)} · <strong className="font-semibold text-encre">{m.auteur}</strong>
                {m.organisation && `, ${m.organisation}`}
              </span>
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-[1.35] text-encre">{m.texte}</p>
            <SuiviActions message={m} onEtat={onEtat} enCours={enCours === m.id} />
          </li>
        );
      })}
    </ul>
  );
}

/** Au-dessus de la zone d'écriture : choisir ce qu'on signale. */
export function ChoixType({ type, onType }: { type: TypeMessage | null; onType: (t: TypeMessage | null) => void }) {
  return (
    <div role="radiogroup" aria-label="Type de message" className="sans-barre -mx-3 flex gap-1.5 overflow-x-auto px-3 lg:mx-0 lg:px-0">
      {ORDRE_TYPES.map((t) => {
        const d = TYPES_MESSAGE[t];
        const Icone = ICONE_TYPE[t];
        const actif = type === t;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onType(actif ? null : t)}
            className="inline-flex h-8 flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-3 text-[13.5px] font-bold transition-colors"
            style={{ color: d.couleur, background: actif ? d.fond : "#FFFFFF", borderColor: actif ? d.couleur : d.fond }}
          >
            <Icone className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
            {d.libelle}
          </button>
        );
      })}
    </div>
  );
}
