"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import IconeCanal from "@/components/echanges/IconeCanal";
import { CANAUX, CANAUX_AUSSI, CANAUX_FAMILLES } from "@/data/canaux";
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

export default function ListeCanaux({ apercus, actif, variante, joursNoel }: Props) {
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

  // Les intentions de prière ont leur page : une ligne de plus, dans le même style.
  const prieres = (
    <li key="prieres">
      <Link
        href="/prieres"
        className={
          ordinateur
            ? "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-encre transition-colors hover:bg-creme"
            : "flex items-center gap-3 pl-3.5 text-encre transition-colors hover:bg-creme"
        }
      >
        <span
          className={`flex flex-shrink-0 items-center justify-center bg-or-pale text-or-fonce ${ordinateur ? "h-[46px] w-[46px] rounded-[15px]" : "h-[52px] w-[52px] rounded-2xl"}`}
          aria-hidden
        >
          <Flame className={ordinateur ? "h-[22px] w-[22px]" : "h-6 w-6"} />
        </span>
        <span className={`flex min-w-0 flex-1 flex-col ${ordinateur ? "gap-0.5" : "gap-[3px] py-3.5 pr-3.5"}`}>
          <span className={`truncate font-bold ${ordinateur ? "text-base" : "text-[17px]"}`}>Intentions de prière</span>
          <span className={`truncate text-encre-douce ${ordinateur ? "text-sm" : "text-[15px]"}`}>Confier une intention, et prier pour celles des autres.</span>
        </span>
      </Link>
    </li>
  );

  const liste = (ids: CanalId[], fin?: React.ReactNode) => (
    <ul
      className={
        ordinateur
          ? "flex flex-col gap-0.5"
          : "overflow-hidden rounded-[22px] border border-sable bg-papier shadow-[0_10px_26px_-20px_rgb(57_48_46/0.45)]"
      }
    >
      {ids.map((id, i) => ligne(id, !fin && i === ids.length - 1))}
      {fin}
    </ul>
  );

  return (
    <nav aria-label="Canaux" className={ordinateur ? "px-2.5" : "px-4"}>
      {/* La coordination solidaire a sa page, derrière le bouton rouge : ici, les autres canaux. */}
      {liste(CANAUX_FAMILLES.filter((c) => c !== "coordination"))}
      <p
        className={`text-xs font-bold uppercase tracking-[0.16em] text-encre-douce ${ordinateur ? "mx-3 mb-1.5 mt-[18px]" : "mb-2.5 mt-[22px]"}`}
      >
        Aussi
      </p>
      {liste(CANAUX_AUSSI, prieres)}
    </nav>
  );
}
