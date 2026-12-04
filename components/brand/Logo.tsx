/**
 * Logo « Cœur de Paris » : le C de Cœur.
 *
 * Un C qui entoure un cœur rouge : C doré sur le bleu nuit, C bleu nuit sur
 * le crème. Choisi le 5 décembre 2026 avec l'identité « Veille de nuit ».
 * Les icônes de l'application (scripts/generate-icons.mjs) et l'image de
 * partage (scripts/generate-og-image.mjs) lisent les tracés dans ce fichier.
 */

/** Le C : un arc de rayon 20 centré en (34.5, 32), ouvert à droite. */
const TRACE_C = "M48.64 17.86A20 20 0 1 0 48.64 46.14";

/** Le cœur, logé dans le C. */
const TRACE_COEUR =
  "M36.5 40.61c-7.06-4.7-10.08-8.32-10.08-12.01 0-2.86 2.27-5.21 5.04-5.21 2.02 0 3.7 1.18 5.04 3.11 1.34-1.93 3.02-3.11 5.04-3.11 2.77 0 5.04 2.35 5.04 5.21 0 3.7-3.02 7.31-10.08 12.01z";

const EPAISSEUR_C = 8.6;

export const COULEURS_LOGO = {
  or: "#EEBA4A",
  nuit: "#15203B",
  coeur: "#C9242C",
  encre: "#39302E",
} as const;

/** Le fond sur lequel le logo est posé. */
export type FondLogo = "nuit" | "clair";

interface MarqueProps {
  className?: string;
  /** C doré sur la nuit, C bleu nuit sur un fond clair. */
  fond?: FondLogo;
  /** Le cœur bat doucement (désactivé si l'utilisateur réduit les animations). */
  battement?: boolean;
  /** Nom lu par les lecteurs d'écran ; sans titre, le logo est décoratif. */
  titre?: string;
  /** Cadre serré autour du C (en-têtes) plutôt que le carré complet. */
  serre?: boolean;
}

/** Le C de Cœur, seul. */
export function LogoMarque({ className, fond = "clair", battement, titre, serre = true }: MarqueProps) {
  return (
    <svg
      viewBox={serre ? "7.5 7.5 49 49" : "0 0 64 64"}
      className={className}
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d={TRACE_C}
        fill="none"
        stroke={fond === "nuit" ? COULEURS_LOGO.or : COULEURS_LOGO.nuit}
        strokeWidth={EPAISSEUR_C}
        strokeLinecap="round"
      />
      <path d={TRACE_COEUR} fill={COULEURS_LOGO.coeur} className={battement ? "coeur-battant" : undefined} />
    </svg>
  );
}

/** Le logo et le nom l'un sous l'autre (pages d'attente, hors ligne). */
export function LogoComplet({ className = "", fond = "clair", battement }: { className?: string; fond?: FondLogo; battement?: boolean }) {
  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <LogoMarque className="h-24 w-24" fond={fond} battement={battement} />
      <span className={`font-display text-3xl font-extrabold tracking-tight ${fond === "nuit" ? "text-white" : "text-encre"}`}>
        Cœur de Paris
      </span>
    </span>
  );
}

/** Le logo et le nom en ligne, pour les en-têtes. */
export function LogoEnLigne({ className = "", fond = "nuit" }: { className?: string; fond?: FondLogo }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMarque className="h-8 w-8 flex-shrink-0 lg:h-9 lg:w-9" fond={fond} />
      <span
        className={`font-display text-xl font-bold tracking-[-0.01em] lg:text-[22px] ${fond === "nuit" ? "text-white" : "text-encre"}`}
      >
        Cœur de Paris
      </span>
    </span>
  );
}
