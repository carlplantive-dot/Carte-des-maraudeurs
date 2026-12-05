"use client";

import Link from "next/link";
import { Check, HandHelping, Info, Package, Plus, Route, TriangleAlert, type LucideIcon } from "lucide-react";
import { ORDRE_TYPES, TYPES_MESSAGE } from "@/data/coordination";
import type { Tournee } from "@/lib/echanges";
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

export type Onglet = "fil" | "suivre" | "equipes";

export function OngletsCoordination({ onglet, onOnglet, nbSuivre, nbEquipes }: { onglet: Onglet; onOnglet: (o: Onglet) => void; nbSuivre: number; nbEquipes: number }) {
  const bouton = (id: Onglet, libelle: string, compte?: React.ReactNode) => {
    const actif = onglet === id;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={actif}
        onClick={() => onOnglet(id)}
        className={`flex h-9 items-center justify-center gap-1.5 rounded-[11px] font-display text-[14px] font-bold transition-colors ${
          actif ? "bg-papier text-encre shadow-[0_1px_3px_rgb(0_0_0/0.1)]" : "text-encre-douce hover:text-encre"
        }`}
      >
        {libelle}
        {compte}
      </button>
    );
  };
  return (
    <div className="flex-shrink-0 border-b border-sable bg-papier px-3 py-2.5 lg:px-6">
      <div role="tablist" aria-label="Coordination des maraudes" className="mx-auto grid max-w-[760px] grid-cols-3 rounded-[14px] bg-creme-fonce p-[3px]">
        {bouton("fil", "Fil")}
        {bouton(
          "suivre",
          "À suivre",
          nbSuivre > 0 && (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coeur px-1 font-sans text-[11.5px] font-bold text-white">{nbSuivre}</span>
          )
        )}
        {bouton("equipes", "Équipes", <span className="font-sans text-[12.5px] font-bold text-encre-pale">{nbEquipes}</span>)}
      </div>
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
      <p className="mx-auto max-w-[760px] px-4 py-10 text-center text-[15px] leading-relaxed text-encre-douce">
        Rien à suivre pour l’instant. Les dons, besoins et urgences signalés restent ici jusqu’à « Réglé ».
      </p>
    );
  }
  return (
    <ul className="mx-auto flex max-w-[760px] flex-col gap-2.5">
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

/** L'onglet « Équipes » : les maraudes prévues ce soir et les itinéraires annoncés. */
export function ListeEquipes({
  tournees,
  itineraires,
  onAnnoncer,
}: {
  tournees: Tournee[];
  itineraires: Message[];
  onAnnoncer: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-2.5">
      <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-encre-douce">
        Ce soir · {tournees.length === 0 ? "aucune maraude prévue" : `${tournees.length} maraude${tournees.length > 1 ? "s" : ""} prévue${tournees.length > 1 ? "s" : ""}`}
      </p>
      {tournees.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-sable bg-papier">
          {tournees.map((t, i) => (
            <li key={t.id} className={i ? "border-t border-sable" : ""}>
              <Link href={`/action/${t.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-creme">
                <span className="w-[52px] flex-shrink-0 font-display text-[16px] font-extrabold text-encre">{t.heure}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-semibold text-encre">{t.lieu}</span>
                  <span className="truncate text-[13px] text-encre-douce">{t.association}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onAnnoncer}
        className="flex h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-or bg-or-pale text-[15px] font-bold text-or-sombre hover:bg-or-clair/60"
      >
        <Plus className="h-[18px] w-[18px]" aria-hidden />
        Annoncer mon itinéraire
      </button>
      {itineraires.length > 0 && (
        <>
          <p className="mt-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-encre-douce">Itinéraires annoncés aujourd’hui</p>
          <ul className="flex flex-col gap-2">
            {itineraires.map((m) => (
              <li key={m.id} className="rounded-2xl border border-sable bg-papier px-3.5 py-2.5">
                <p className="flex items-center gap-2 text-[12.5px] text-encre-douce">
                  <Route className="h-3.5 w-3.5 flex-shrink-0" style={{ color: TYPES_MESSAGE.trajet.couleur }} aria-hidden />
                  <strong className="font-display text-[14px] font-bold text-encre">{m.auteur}</strong>
                  <span className="min-w-0 truncate">
                    {m.organisation ? `${m.organisation} · ` : ""}
                    {heureDe(m.creeLe)}
                  </span>
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-[1.35] text-encre">{m.texte}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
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
