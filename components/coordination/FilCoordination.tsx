"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import { SuiviActions } from "@/components/communaute/Coordination";
import { GENRES_FIL, genreDe, type GenreFil, ORDRE_GENRES } from "@/data/coordination";
import { debutSoiree } from "@/data/maraudesInscrites";
import type { EtatSuivi, Message } from "@/types/communaute";

/**
 * Le Fil de la Coordination (Veille Paris Centre) : ce qui remonte des
 * maraudes ce soir, puis ce que les équipes d'avant ont laissé (7 jours),
 * du plus récent au plus ancien. Les itinéraires n'y sont pas : ils sont sur
 * la carte du quartier.
 */

const DUREE_AVANT_JOURS = 7;
const CHIP = "inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-2.5 font-bold";

const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" });

function quand(iso: string, avant: boolean, maintenant: number | null): string {
  const heure = formatHeure.format(new Date(iso)).replace(":", " h ");
  if (!avant) return heure;
  const jours = maintenant ? Math.floor((debutSoiree(maintenant) - Date.parse(iso)) / 86_400_000) : 1;
  return `${jours < 1 ? "hier" : formatJour.format(new Date(iso))} · ${heure}`;
}

/** « CSVPJ · groupe 1 · Karim » */
function signature(m: Message): { qui: string; prenom?: string } {
  if (!m.organisation) return { qui: m.auteur };
  return { qui: `${m.organisation}${m.groupe ? ` · groupe ${m.groupe}` : ""}`, prenom: m.auteur };
}

function Ligne({
  m,
  avant,
  maintenant,
  moi,
  canalId,
  enCours,
  onEtat,
  onMasquer,
}: {
  m: Message;
  avant: boolean;
  maintenant: number | null;
  moi: boolean;
  canalId: "coordination";
  enCours: boolean;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onMasquer: () => void;
}) {
  const g = genreDe(m)!;
  const d = GENRES_FIL[g];
  const { qui, prenom } = signature(m);
  return (
    <li className={`border-b border-[#EEF0F3] px-3.5 py-3 last:border-b-0 ${moi ? "bg-or-pale" : ""}`}>
      <div className="flex items-start gap-2 text-[12.5px]">
        <span className={`${CHIP} py-0.5 text-[11.5px] text-white`} style={{ background: d.couleur }}>
          {d.libelle}
        </span>
        <span className="min-w-0 flex-1 pt-0.5 font-bold leading-tight text-nuit">
          {qui}
          {prenom && <span className="font-semibold text-[#6B7280]"> · {moi ? "vous" : prenom}</span>}
        </span>
        <time dateTime={m.creeLe} className="flex-shrink-0 pt-0.5 text-[#8A90A0]">
          {quand(m.creeLe, avant, maintenant)}
        </time>
        {!moi && <BoutonSignalerAbus type="message" id={m.id} canal={canalId} icone onSignale={onMasquer} />}
      </div>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-snug text-nuit">
        {m.lieu && <span className="font-bold">{m.lieu} · </span>}
        {m.texte}
      </p>
      {m.suivi &&
        (m.suivi.etat === "regle" ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-bold text-[#2E7A4E]">
            <Check className="h-3.5 w-3.5" aria-hidden /> Réglé{m.suivi.par ? ` par ${m.suivi.par}` : ""}
          </p>
        ) : (
          <SuiviActions message={m} onEtat={onEtat} enCours={enCours} />
        ))}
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
}: {
  messages: Message[];
  mesMessages: string[];
  maintenant: number | null;
  enCours: string | null;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onMasquer: (id: string) => void;
}) {
  const [filtre, setFiltre] = useState<GenreFil | null>(null);
  const instant = maintenant;
  const debut = instant ? debutSoiree(instant) : 0;
  const limiteAvant = debut - DUREE_AVANT_JOURS * 86_400_000;

  const tries = messages.filter((m) => genreDe(m) && (!filtre || genreDe(m) === filtre)).reverse();
  const direct = tries.filter((m) => Date.parse(m.creeLe) >= debut);
  const avant = tries.filter((m) => Date.parse(m.creeLe) < debut && Date.parse(m.creeLe) >= limiteAvant).slice(0, 40);
  const compte = (g: GenreFil) => messages.filter((m) => genreDe(m) === g && Date.parse(m.creeLe) >= limiteAvant).length;

  const liste = (l: Message[], estAvant: boolean) => (
    <ul className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#E4E6EB]">
      {l.map((m) => (
        <Ligne
          key={m.id}
          m={m}
          avant={estAvant}
          maintenant={instant}
          moi={mesMessages.includes(m.id)}
          canalId="coordination"
          enCours={enCours === m.id}
          onEtat={onEtat}
          onMasquer={() => onMasquer(m.id)}
        />
      ))}
    </ul>
  );

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-2 pb-2">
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

      <h2 className="px-1.5 pt-1 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#6B7280]">Ce soir, en direct</h2>
      {direct.length ? (
        liste(direct, false)
      ) : (
        <p className="rounded-2xl bg-white px-4 py-3.5 text-[14.5px] leading-snug text-[#6B7280] ring-1 ring-[#E4E6EB]">
          {filtre
            ? `Rien de ce type ce soir.`
            : "Rien pour l’instant ce soir. Un passage, un besoin, une info : écrivez-le en bas, les autres équipes le voient tout de suite."}
        </p>
      )}

      {avant.length > 0 && (
        <>
          <h2 className="px-1.5 pt-3 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#6B7280]">Laissé par les équipes d’avant</h2>
          {liste(avant, true)}
        </>
      )}
    </div>
  );
}

/** Le menu « + » de la zone d'écriture : la sorte de message. */
export function MenuGenres({ onChoisir, onFermer }: { onChoisir: (g: GenreFil) => void; onFermer: () => void }) {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [onFermer]);
  return (
    <>
      <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Fermer le menu" tabIndex={-1} onClick={onFermer} />
      <div
        role="menu"
        aria-label="Type de message"
        className="absolute bottom-full left-0 z-20 mb-2 w-[min(300px,calc(100vw-24px))] rounded-2xl border border-[#E4E6EB] bg-white p-1.5 shadow-[0_14px_36px_-12px_rgb(21_32_59/0.4)]"
      >
        <p className="px-2.5 pb-1 pt-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#6B7280]">Type de message</p>
        {ORDRE_GENRES.map((g) => {
          const d = GENRES_FIL[g];
          return (
            <button
              key={g}
              type="button"
              role="menuitem"
              onClick={() => onChoisir(g)}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left hover:bg-[#F6F7F9]"
            >
              <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: d.couleur }} aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="text-[15.5px] font-bold leading-tight text-nuit">{d.libelle}</span>
                <span className="text-[13px] leading-snug text-[#6B7280]">{d.aide}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
