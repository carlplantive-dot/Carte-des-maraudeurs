"use client";

import { useState } from "react";
import { Check, Clock, MessageCircle, ShieldCheck } from "lucide-react";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import { SuiviActions } from "@/components/communaute/Coordination";
import { DUREE_A_REVOIR_J, DUREE_FIL_H, GENRES_FIL, genreDe, type GenreFil, ORDRE_GENRES, visibleDansLeFil } from "@/data/coordination";
import { debutSoiree } from "@/data/maraudesInscrites";
import type { EtatSuivi, Message } from "@/types/communaute";

/**
 * Le Fil de la Coordination (Veille Paris Centre) : ce qui remonte des
 * maraudes ce soir, ce que les équipes d'avant ont laissé (48 h), et les
 * repères « à revoir » (7 jours au plus). Signé par la maraude, jamais par un
 * prénom. Les itinéraires n'y sont pas : ils sont sur la carte du quartier.
 */

const CHIP = "inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-2.5 font-bold";
const TITRE = "px-1.5 pt-1 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#6B7280]";

const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" });

function quand(iso: string, avant: boolean, maintenant: number | null): string {
  const heure = formatHeure.format(new Date(iso)).replace(":", " h ");
  if (!avant) return heure;
  const jours = maintenant ? Math.floor((debutSoiree(maintenant) - Date.parse(iso)) / 86_400_000) : 1;
  return `${jours < 1 ? "hier" : formatJour.format(new Date(iso))} · ${heure}`;
}

/** « disparaît dans 47 h », « dans 5 j » */
function disparait(m: Message, maintenant: number | null): string | null {
  if (!maintenant) return null;
  const duree = m.sorte === "revoir" ? DUREE_A_REVOIR_J * 86_400_000 : DUREE_FIL_H * 3_600_000;
  const reste = duree - (maintenant - Date.parse(m.creeLe));
  if (reste <= 0) return null;
  // L'horloge de la page avance par minutes : un message tout juste envoyé reste à « 48 h ».
  if (m.sorte === "revoir") return `dans ${Math.min(DUREE_A_REVOIR_J, Math.ceil(reste / 86_400_000))} j`;
  const heures = Math.min(DUREE_FIL_H, Math.ceil(reste / 3_600_000));
  return heures <= 1 ? "dans moins d’1 h" : `dans ${heures} h`;
}

/** La maraude qui signe : jamais le prénom de la personne qui écrit. */
export const signatureFil = (m: Pick<Message, "auteur" | "organisation">) => m.organisation || m.auteur;

function Ligne({
  m,
  avant,
  maintenant,
  moi,
  enCours,
  onEtat,
  onMasquer,
  onContacter,
}: {
  m: Message;
  avant: boolean;
  maintenant: number | null;
  moi: boolean;
  enCours: boolean;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onMasquer: () => void;
  onContacter: (nom: string) => void;
}) {
  const g = genreDe(m)!;
  const d = GENRES_FIL[g];
  const qui = signatureFil(m);
  const fin = disparait(m, maintenant);
  const [texte, ...precision] = m.texte.split("\n");
  return (
    <li className={`border-b border-[#EEF0F3] px-3.5 py-3 last:border-b-0 ${moi ? "bg-or-pale" : ""}`}>
      <div className="flex items-center gap-2 text-[12.5px]">
        <span className={`${CHIP} py-0.5 text-[11.5px] text-white`} style={{ background: d.couleur }}>
          {m.sorte === "revoir" ? "À revoir" : d.libelle}
        </span>
        <span className="min-w-0 flex-1 truncate font-bold leading-tight text-nuit">
          {qui}
          {moi && <span className="font-semibold text-[#6B7280]"> · vous</span>}
        </span>
        <time dateTime={m.creeLe} className="flex-shrink-0 text-[#8A90A0]">
          {quand(m.creeLe, avant, maintenant)}
        </time>
      </div>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] font-semibold leading-snug text-nuit">
        {m.lieu && <span className="font-bold text-[#6B7280]">{m.lieu} · </span>}
        {texte}
      </p>
      {precision.length > 0 && <p className="mt-1 whitespace-pre-wrap break-words text-[14.5px] leading-snug text-[#4B5263]">{precision.join("\n")}</p>}
      {m.suivi &&
        (m.suivi.etat === "regle" ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-bold text-[#2E7A4E]">
            <Check className="h-3.5 w-3.5" aria-hidden /> Réglé{m.suivi.par ? ` par ${m.suivi.par}` : ""}
          </p>
        ) : (
          <SuiviActions message={m} onEtat={onEtat} enCours={enCours} />
        ))}
      <div className="mt-2 flex items-center gap-2">
        {!moi && (
          <button
            type="button"
            onClick={() => onContacter(qui)}
            className={`${CHIP} h-8 bg-white text-[13px] text-nuit ring-1 ring-[#DADDE3] transition-colors hover:ring-nuit`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> Contacter l’équipe
          </button>
        )}
        {fin && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-[#8A90A0]">
            <Clock className="h-3 w-3" aria-hidden /> disparaît {fin}
          </span>
        )}
        {!moi && <BoutonSignalerAbus type="message" id={m.id} canal="coordination" icone onSignale={onMasquer} />}
      </div>
    </li>
  );
}

export default function FilCoordination({
  messages,
  mesMessages,
  maintenant,
  enCours,
  onEtat,
  onMasquer,
  onContacter,
  onCharte,
}: {
  messages: Message[];
  mesMessages: string[];
  maintenant: number | null;
  enCours: string | null;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onMasquer: (id: string) => void;
  onContacter: (nom: string) => void;
  onCharte: () => void;
}) {
  const [filtre, setFiltre] = useState<GenreFil | null>(null);
  const debut = maintenant ? debutSoiree(maintenant) : 0;

  const encore = maintenant ? messages.filter((m) => genreDe(m) && visibleDansLeFil(m, maintenant)) : [];
  const tries = encore.filter((m) => !filtre || genreDe(m) === filtre).reverse();
  const direct = tries.filter((m) => Date.parse(m.creeLe) >= debut);
  const avant = tries.filter((m) => Date.parse(m.creeLe) < debut && m.sorte !== "revoir");
  const aRevoir = tries.filter((m) => Date.parse(m.creeLe) < debut && m.sorte === "revoir");
  const compte = (g: GenreFil) => encore.filter((m) => genreDe(m) === g).length;

  const liste = (l: Message[], estAvant: boolean) => (
    <ul className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#E4E6EB]">
      {l.map((m) => (
        <Ligne
          key={m.id}
          m={m}
          avant={estAvant}
          maintenant={maintenant}
          moi={mesMessages.includes(m.id)}
          enCours={enCours === m.id}
          onEtat={onEtat}
          onMasquer={() => onMasquer(m.id)}
          onContacter={onContacter}
        />
      ))}
    </ul>
  );

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-2 pb-2">
      <p className="flex items-start gap-2 rounded-xl bg-[#EEF2F8] px-3 py-2 text-[13px] leading-snug text-nuit">
        <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2F6FC0]" aria-hidden />
        <span className="min-w-0 flex-1">
          Des situations et des lieux publics, <strong>jamais de nom ni d’adresse</strong>. Les messages disparaissent du Fil après 48 h.{" "}
          <button type="button" onClick={onCharte} className="font-bold text-[#2F6FC0] underline-offset-2 hover:underline">
            La charte
          </button>
        </span>
      </p>

      <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          aria-pressed={!filtre}
          onClick={() => setFiltre(null)}
          className={`${CHIP} h-8 text-[13px] ${!filtre ? "bg-nuit text-white" : "bg-white text-nuit ring-1 ring-[#DADDE3]"}`}
        >
          Tout
        </button>
        {ORDRE_GENRES.map((g) => {
          const actif = filtre === g;
          const n = compte(g);
          return (
            <button
              key={g}
              type="button"
              aria-pressed={actif}
              onClick={() => setFiltre(actif ? null : g)}
              className={`${CHIP} h-8 text-[13px] ${actif ? "text-white" : "bg-white text-nuit ring-1 ring-[#DADDE3]"} ${n === 0 && !actif ? "opacity-55" : ""}`}
              style={actif ? { background: GENRES_FIL[g].couleur } : undefined}
            >
              {!actif && <span className="h-2 w-2 rounded-full" style={{ background: GENRES_FIL[g].couleur }} aria-hidden />}
              {GENRES_FIL[g].libelle}
            </button>
          );
        })}
      </div>

      <h2 className={TITRE}>Ce soir, en direct</h2>
      {direct.length ? (
        liste(direct, false)
      ) : (
        <p className="rounded-2xl bg-white px-4 py-3.5 text-[14.5px] leading-snug text-[#6B7280] ring-1 ring-[#E4E6EB]">
          {filtre
            ? "Rien de ce type ce soir."
            : "Rien pour l’instant ce soir. Touchez « Phrases » ou écrivez un message en bas : les autres équipes le voient tout de suite."}
        </p>
      )}

      {avant.length > 0 && (
        <>
          <h2 className={`${TITRE} pt-3`}>Laissé par les équipes d’avant</h2>
          {liste(avant, true)}
        </>
      )}

      {aRevoir.length > 0 && (
        <>
          <h2 className={`${TITRE} pt-3`}>À revoir · 7 jours au plus</h2>
          {liste(aRevoir, true)}
        </>
      )}
    </div>
  );
}
