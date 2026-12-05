"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EtiquetteType, ICONE_TYPE } from "@/components/communaute/Coordination";
import IconeCanal from "@/components/echanges/IconeCanal";
import type { Tournee } from "@/lib/echanges";
import { CANAUX, CANAUX_AUSSI, CANAUX_ECHANGES, CANAUX_FAMILLES } from "@/data/canaux";
import { useMonte } from "@/lib/client/hooks";
import { cleVu } from "@/lib/client/vu";
import { TYPES_MESSAGE } from "@/data/coordination";
import { CanalId, Message, TypeMessage } from "@/types/communaute";

/** Les raccourcis d'écriture de la coordination : ce qu'on signale le plus en tournée. */
const RACCOURCIS: TypeMessage[] = ["trajet", "distribuer", "besoin", "urgence"];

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
  /** Les dons, besoins et urgences pas encore réglés (téléphone). */
  suivis?: Message[];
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

export default function ListeCanaux({ apercus, actif, variante, joursNoel, ceSoir = [], suivis = [] }: Props) {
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

  if (!ordinateur) {
    // Téléphone : la coordination des maraudes occupe le haut de l'écran, puis les autres canaux.
    const autres = CANAUX_ECHANGES.filter((id) => id !== "coordination");
    const apercuM = apercus.coordination;
    const nM = nonLus.coordination ?? 0;
    const lien = "/echanges/coordination";
    return (
      <nav aria-label="Canaux" className="flex flex-col gap-2.5 px-4">
        <section
          aria-labelledby="titre-coordination"
          className="overflow-hidden rounded-[22px] border border-sable bg-papier shadow-[0_14px_30px_-22px_rgb(21_32_59/0.6)]"
        >
          <Link href={lien} className="flex items-center gap-3 bg-nuit px-4 py-3 text-white transition-colors hover:bg-nuit-claire">
            <IconeCanal canal="coordination" taille="sm" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span id="titre-coordination" className="truncate text-[17px] font-bold leading-tight">
                Coordination des maraudes
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-nuit-doux">
                <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#5BD08A]" aria-hidden />
                En direct · {ceSoir.length === 0 ? "aucune maraude prévue" : `${ceSoir.length} maraude${ceSoir.length > 1 ? "s" : ""} ce soir`}
              </span>
            </span>
            {nM > 0 ? <Pastille n={nM} /> : <ArrowRight className="h-5 w-5 flex-shrink-0 text-or" aria-hidden />}
          </Link>

          <div className="flex flex-col gap-3 px-3.5 pb-3.5 pt-3">
            {ceSoir.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-encre-douce">Ce soir</p>
                <ul className="sans-barre -mx-3.5 flex gap-2 overflow-x-auto px-3.5">
                  {ceSoir.map((t) => (
                    <li key={t.id} className="w-[150px] flex-shrink-0">
                      <Link href={`/action/${t.id}`} className="flex h-full flex-col rounded-[14px] border border-sable bg-creme px-3 py-2 hover:border-or">
                        <span className="font-display text-[15px] font-extrabold leading-tight text-encre">{t.heure}</span>
                        <span className="truncate text-[13.5px] font-semibold text-encre">{t.lieu}</span>
                        <span className="truncate text-[12px] text-encre-douce">{t.association}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <p className={`mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] ${suivis.length ? "text-coeur-fonce" : "text-encre-douce"}`}>
                À suivre{suivis.length ? ` · ${suivis.length}` : ""}
              </p>
              {suivis.length === 0 ? (
                <p className="text-[14px] text-encre-douce">Aucun don, besoin ni urgence en attente.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {suivis.slice(0, 2).map((m) => {
                    const d = TYPES_MESSAGE[m.type!];
                    const pris = m.suivi?.etat === "pris" && m.suivi.par;
                    return (
                      <li key={m.id}>
                        <Link
                          href={`${lien}?vue=suivre`}
                          className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 ${m.type === "urgence" ? "border-coeur-bord bg-[#FFF4F2]" : "border-sable bg-creme"}`}
                        >
                          <EtiquetteType type={m.type!} petite />
                          <span className="min-w-0 flex-1 truncate text-[14px] text-encre">{m.texte}</span>
                          <span className={`flex-shrink-0 text-[12px] font-bold ${pris ? "text-sauge-fonce" : "text-coeur"}`}>
                            {pris ? d.pris?.(m.suivi!.par!) : "En attente"}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  {suivis.length > 2 && (
                    <li>
                      <Link href={`${lien}?vue=suivre`} className="px-1 text-[13px] font-bold text-coeur">
                        Et {suivis.length - 2} autre{suivis.length - 2 > 1 ? "s" : ""}
                      </Link>
                    </li>
                  )}
                </ul>
              )}
            </div>

            {apercuM && (
              <Link href={lien} className="flex items-center gap-2 border-t border-sable pt-2.5 text-[14px] text-encre-douce">
                <span className="min-w-0 flex-1 truncate">
                  <strong className="font-semibold text-encre">{apercuM.auteur} :</strong> {apercuM.texte}
                </span>
                <span className={`flex-shrink-0 text-[12.5px] ${nM > 0 ? "font-bold text-coeur" : "font-semibold"}`}>{apercuM.heure}</span>
              </Link>
            )}

            <div className="grid grid-cols-4 gap-1.5">
              {RACCOURCIS.map((t) => {
                const d = TYPES_MESSAGE[t];
                const Icone = ICONE_TYPE[t];
                return (
                  <Link
                    key={t}
                    href={`${lien}?ecrire=${t}`}
                    className="flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] font-bold leading-tight transition hover:brightness-95"
                    style={{ background: d.fond, color: d.couleur }}
                  >
                    <Icone className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
                    {d.libelle}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-encre-douce">Les autres canaux</p>
        {liste(autres)}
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
