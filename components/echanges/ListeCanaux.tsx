"use client";

import { useMemo } from "react";
import Link from "next/link";
import IconeCanal, { APPARENCE_CANAL } from "@/components/echanges/IconeCanal";
import type { Tournee } from "@/lib/echanges";
import { CANAUX, CANAUX_AUSSI, CANAUX_ECHANGES, CANAUX_FAMILLES } from "@/data/canaux";
import { useMonte } from "@/lib/client/hooks";
import { cleVu } from "@/lib/client/vu";
import { CanalId } from "@/types/communaute";

/** Le dernier message d'un canal, pour la liste façon messagerie. */
export interface Apercu {
  auteur: string;
  texte: string;
  /** « 19:06 », « Hier », « Lun. »… */
  heure: string;
  /** Dates des messages récents, pour compter les non-lus. */
  recents: string[];
}

interface Props {
  apercus: Partial<Record<CanalId, Apercu>>;
  /** Le canal ouvert (sur ordinateur, la liste reste à côté de la conversation). */
  actif?: CanalId;
  variante: "telephone" | "ordinateur";
  /** Jours avant le Noël des sans-abris. */
  joursNoel?: number;
  /** Les maraudes prévues ce soir, montrées sur la carte du canal Maraudes (téléphone). */
  ceSoir?: Tournee[];
}

/** Les messages arrivés depuis la dernière visite du canal (rien à la première visite). */
function useNonLus(apercus: Props["apercus"], actif?: CanalId): Partial<Record<CanalId, number>> {
  const monte = useMonte();
  return useMemo(() => {
    const nonLus: Partial<Record<CanalId, number>> = {};
    if (!monte) return nonLus;
    for (const [canal, apercu] of Object.entries(apercus) as [CanalId, Apercu][]) {
      if (canal === actif) continue;
      let vu: string | null = null;
      try {
        vu = localStorage.getItem(cleVu(canal));
      } catch {
        vu = null;
      }
      if (vu) nonLus[canal] = apercu.recents.filter((c) => c > vu).length;
    }
    return nonLus;
  }, [monte, apercus, actif]);
}

function Pastille({ n, petite }: { n: number; petite?: boolean }) {
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center rounded-full bg-coeur font-bold text-white ${
        petite ? "h-5 min-w-5 px-1.5 text-xs" : "h-[22px] min-w-[22px] px-[7px] text-[12.5px]"
      }`}
    >
      {n > 99 ? "99+" : n}
      <span className="sr-only"> {n > 1 ? "nouveaux messages" : "nouveau message"}</span>
    </span>
  );
}

export default function ListeCanaux({ apercus, actif, variante, joursNoel, ceSoir = [] }: Props) {
  const nonLus = useNonLus(apercus, actif);
  const ordinateur = variante === "ordinateur";

  const ligne = (id: CanalId, derniere: boolean) => {
    const apercu = apercus[id];
    const n = nonLus[id] ?? 0;
    const estActif = id === actif;
    return (
      <li key={id}>
        <Link
          href={`/echanges/${id}`}
          aria-current={estActif ? "page" : undefined}
          className={
            ordinateur
              ? `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-encre transition-colors ${estActif ? "bg-creme-fonce" : "hover:bg-creme"}`
              : "flex items-center gap-3 pl-3.5 text-encre transition-colors hover:bg-creme"
          }
        >
          <IconeCanal canal={id} taille={ordinateur ? "md" : "lg"} />
          <span
            className={`flex min-w-0 flex-1 flex-col ${ordinateur ? "gap-0.5" : `gap-[3px] py-3.5 pr-3.5 ${derniere ? "" : "border-b border-sable"}`}`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className={`truncate font-bold ${ordinateur ? "text-base" : "text-[17px]"}`}>{CANAUX[id].nom}</span>
                {id === "noel" && joursNoel !== undefined && (
                  <span className="flex-shrink-0 rounded-full bg-nuit px-2 text-xs font-bold text-or-vif">
                    {joursNoel === 0 ? "Jour J" : `J-${joursNoel}`}
                  </span>
                )}
              </span>
              {apercu && (
                <span className={`flex-shrink-0 ${ordinateur ? "text-[12.5px]" : "text-[13px]"} ${n > 0 ? "font-bold text-coeur" : "font-semibold text-encre-douce"}`}>
                  {apercu.heure}
                </span>
              )}
            </span>
            <span className="flex items-center gap-2">
              <span className={`min-w-0 flex-1 truncate text-encre-douce ${ordinateur ? "text-sm" : "text-[15px]"}`}>
                {apercu ? (
                  <>
                    <strong className="font-semibold text-encre">{apercu.auteur} :</strong> {apercu.texte}
                  </>
                ) : (
                  CANAUX[id].description
                )}
              </span>
              {n > 0 && <Pastille n={n} petite={ordinateur} />}
            </span>
          </span>
        </Link>
      </li>
    );
  };

  const liste = (ids: CanalId[]) => (
    <ul
      className={
        ordinateur
          ? "flex flex-col gap-0.5"
          : "overflow-hidden rounded-[22px] border border-sable bg-papier shadow-[0_10px_26px_-20px_rgb(57_48_46/0.45)]"
      }
    >
      {ids.map((id, i) => ligne(id, i === ids.length - 1))}
    </ul>
  );

  const badgeNoel = (id: CanalId) =>
    id === "noel" && joursNoel !== undefined ? (
      <span className="flex-shrink-0 rounded-full bg-nuit px-2 text-xs font-bold text-or-vif">{joursNoel === 0 ? "Jour J" : `J-${joursNoel}`}</span>
    ) : null;

  if (!ordinateur) {
    // Téléphone : le canal Maraudes en grand, avec les tournées du soir, puis les autres canaux en tuiles.
    const [premier, ...autres] = CANAUX_ECHANGES;
    const apercuPremier = apercus[premier];
    const nPremier = nonLus[premier] ?? 0;
    const visibles = ceSoir.slice(0, 3);
    return (
      <nav aria-label="Canaux" className="flex flex-col gap-2.5 px-4">
        <Link
          href={`/echanges/${premier}`}
          className="block rounded-[22px] bg-nuit p-4 text-white shadow-[0_14px_30px_-20px_rgb(21_32_59/0.8)] transition-colors hover:bg-nuit-claire"
        >
          <span className="flex items-center gap-3">
            <IconeCanal canal={premier} taille="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[17px] font-bold leading-tight">{CANAUX[premier].nom}</span>
              <span className="truncate text-[13.5px] text-nuit-doux">
                {apercuPremier ? (
                  <>
                    <strong className="font-semibold text-nuit-lien">{apercuPremier.auteur} :</strong> {apercuPremier.texte}
                  </>
                ) : (
                  CANAUX[premier].description
                )}
              </span>
            </span>
            <span className="flex flex-shrink-0 flex-col items-end gap-1">
              {apercuPremier && <span className={`text-[13px] ${nPremier > 0 ? "font-bold text-or-vif" : "text-nuit-doux"}`}>{apercuPremier.heure}</span>}
              {nPremier > 0 && <Pastille n={nPremier} />}
            </span>
          </span>
          <span className="mt-3.5 block text-xs font-bold uppercase tracking-[0.16em] text-or">
            Ce soir · {ceSoir.length === 0 ? "aucune maraude prévue" : `${ceSoir.length} maraude${ceSoir.length > 1 ? "s" : ""} prévue${ceSoir.length > 1 ? "s" : ""}`}
          </span>
          {visibles.length > 0 && (
            <span className="mt-1.5 flex flex-col">
              {visibles.map((t) => (
                <span key={t.id} className="flex items-start gap-3 border-t border-white/10 py-2">
                  <span className="w-12 flex-shrink-0 font-display text-[15px] font-extrabold">{t.heure}</span>
                  <span className="flex min-w-0 flex-1 flex-col text-sm leading-snug">
                    <span className="truncate font-semibold text-white">{t.lieu}</span>
                    <span className="truncate text-[13px] text-nuit-doux">{t.association}</span>
                  </span>
                </span>
              ))}
              {ceSoir.length > visibles.length && (
                <span className="border-t border-white/10 pt-2 text-[13px] font-semibold text-nuit-doux">
                  Et {ceSoir.length - visibles.length} autre{ceSoir.length - visibles.length > 1 ? "s" : ""} dans le canal
                </span>
              )}
            </span>
          )}
        </Link>
        <ul className="grid grid-cols-2 gap-2.5">
          {autres.map((id) => {
            const apercu = apercus[id];
            const n = nonLus[id] ?? 0;
            const a = APPARENCE_CANAL[id];
            return (
              <li key={id}>
                <Link
                  href={`/echanges/${id}`}
                  className="relative flex h-full min-h-[104px] flex-col gap-1.5 rounded-[18px] border border-black/[0.03] p-3 text-encre transition hover:brightness-[0.98]"
                  style={{ background: a.image ? "#FFFFFF" : a.fond }}
                >
                  <span className={`flex items-start gap-2 ${n > 0 ? "pr-6" : ""}`}>
                    <IconeCanal canal={id} taille="xs" />
                    <span className="min-w-0 text-[15px] font-bold leading-tight">{CANAUX[id].nom}</span>
                  </span>
                  {badgeNoel(id) && <span className="flex">{badgeNoel(id)}</span>}
                  <span className="line-clamp-2 text-[13.5px] leading-snug text-encre-douce">
                    {apercu ? (
                      <>
                        <strong className="font-semibold text-encre">{apercu.auteur} :</strong> {apercu.texte}
                      </>
                    ) : (
                      CANAUX[id].description
                    )}
                  </span>
                  {apercu && <span className={`mt-auto text-xs ${n > 0 ? "font-bold text-coeur" : "text-encre-douce"}`}>{apercu.heure}</span>}
                  {n > 0 && (
                    <span className="absolute right-2.5 top-2.5">
                      <Pastille n={n} petite />
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Canaux" className={ordinateur ? "px-2.5" : "px-4"}>
      {liste(CANAUX_FAMILLES)}
      <p
        className={`text-xs font-bold uppercase tracking-[0.16em] text-encre-douce ${ordinateur ? "mx-3 mb-1.5 mt-[18px]" : "mb-2.5 mt-[22px]"}`}
      >
        Aussi
      </p>
      {liste(CANAUX_AUSSI)}
    </nav>
  );
}
