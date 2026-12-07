import { NOM_APPLI } from "@/lib/marque";

/**
 * Logo de l'application : « Le signal au cœur ».
 *
 * Choisi par Carlito le 7 décembre 2026 (piste 32 du canevas des logos) :
 * un cœur mandarine au centre, des ondes autour. On se prévient, on se
 * répond, pour quelqu'un. Les petites ondes sont blanches sur le bleu nuit
 * (bleu nuit sur le clair), les grandes en or, le cœur en orange mandarine.
 * Les icônes de l'application (scripts/generate-icons.mjs) et l'image de
 * partage (scripts/generate-og-image.mjs) lisent les tracés dans ce fichier.
 */

/** Les petites ondes, de part et d'autre du cœur (repère 64 × 64, en trait). */
const TRACE_ONDES_PROCHES = "M20.5 20.5a16.3 16.3 0 0 0 0 23M43.5 20.5a16.3 16.3 0 0 1 0 23";

/** Les grandes ondes (en trait). */
const TRACE_ONDES_LOIN = "M12 12a28.3 28.3 0 0 0 0 40M52 12a28.3 28.3 0 0 1 0 40";

const EPAISSEUR_ONDES = 5;

/** Le cœur. */
const TRACE_COEUR = "M32 42.02 C25.73 37.66 22.98 34.14 22.98 30.53 c0 -2.85 2.18 -5.13 4.94 -5.13 c1.9 0 3.23 1.04 4.08 2.56 c0.85 -1.52 2.18 -2.56 4.08 -2.56 c2.75 0 4.94 2.28 4.94 5.13 c0 3.61 -2.75 7.12 -9.03 11.49 z";

export const COULEURS_LOGO = {
  or: "#EEBA4A",
  nuit: "#15203B",
  coeur: "#FF6A13",
  encre: "#39302E",
} as const;

/** Le fond sur lequel le logo est posé. */
export type FondLogo = "nuit" | "clair";

interface MarqueProps {
  className?: string;
  /** Le fond sous le logo : les petites ondes (et le nom) passent en blanc sur la nuit. */
  fond?: FondLogo;
  /** Le cœur bat doucement (désactivé si l'utilisateur réduit les animations). */
  battement?: boolean;
  /** Nom lu par les lecteurs d'écran ; sans titre, le logo est décoratif. */
  titre?: string;
}

/** Le cœur et ses ondes, seuls. */
export function LogoMarque({ className, battement, titre, fond = "clair" }: MarqueProps) {
  const proches = fond === "nuit" ? "#FFFFFF" : COULEURS_LOGO.nuit;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={TRACE_ONDES_PROCHES} fill="none" stroke={proches} strokeWidth={EPAISSEUR_ONDES} strokeLinecap="round" />
      <path d={TRACE_ONDES_LOIN} fill="none" stroke={COULEURS_LOGO.or} strokeWidth={EPAISSEUR_ONDES} strokeLinecap="round" />
      <path d={TRACE_COEUR} fill={COULEURS_LOGO.coeur} className={battement ? "coeur-battant" : undefined} />
    </svg>
  );
}

/** Le logo et le nom l'un sous l'autre (pages d'attente, hors ligne). */
export function LogoComplet({ className = "", fond = "clair", battement }: { className?: string; fond?: FondLogo; battement?: boolean }) {
  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <LogoMarque className="h-24 w-24" fond={fond} battement={battement} />
      <span className={`text-center font-display text-3xl font-extrabold tracking-tight ${fond === "nuit" ? "text-white" : "text-encre"}`}>
        {NOM_APPLI}
      </span>
    </span>
  );
}

/** Le logo et le nom en ligne, pour les en-têtes. */
export function LogoEnLigne({ className = "", fond = "nuit" }: { className?: string; fond?: FondLogo }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMarque className="h-9 w-9 flex-shrink-0 lg:h-10 lg:w-10" fond={fond} />
      <span
        className={`font-display text-xl font-bold tracking-[-0.01em] lg:text-[22px] ${fond === "nuit" ? "text-white" : "text-encre"}`}
      >
        {NOM_APPLI}
      </span>
    </span>
  );
}
