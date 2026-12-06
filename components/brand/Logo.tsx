import { NOM_APPLI } from "@/lib/marque";

/**
 * Logo de l'application : « Le toit veilleur ».
 *
 * Choisi par Carlito le 6 décembre 2026 (piste 1 du canevas des logos) :
 * le toit et la cheminée de l'association, une lune pour la nuit, et le cœur
 * rouge abrité dessous. Un foyer qui veille. Mêmes couleurs sur le bleu nuit
 * et sur le clair ; reste net en tout petit (en-tête, icône du téléphone).
 * Les icônes de l'application (scripts/generate-icons.mjs) et l'image de
 * partage (scripts/generate-og-image.mjs) lisent les tracés dans ce fichier.
 */

/** Le toit : une ligne épaisse aux bouts arrondis (repère 64 × 64). */
const TRACE_TOIT = "M9 33.5 32 13l23 20.5";
const EPAISSEUR_TOIT = 6.2;

/** La cheminée et la lune (formes pleines, en or). */
const TRACE_OR = "M42.2 13.2h6.4v13.2l-6.4-5.7z M15.6 7.2a6.3 6.3 0 1 0 6.6 8.9 5.1 5.1 0 1 1-6.6-8.9z";

/** Le cœur. */
const TRACE_COEUR = "M32 56 C22.62 49.46 18.5 44.21 18.5 38.81 c0 -4.26 3.27 -7.67 7.39 -7.67 c2.84 0 4.83 1.56 6.11 3.84 c1.28 -2.27 3.27 -3.84 6.11 -3.84 c4.12 0 7.39 3.41 7.39 7.67 c0 5.4 -4.12 10.66 -13.5 17.19 z";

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
  /** Le fond sous le logo (le dessin garde ses couleurs ; le nom, lui, change de couleur). */
  fond?: FondLogo;
  /** Le cœur bat doucement (désactivé si l'utilisateur réduit les animations). */
  battement?: boolean;
  /** Nom lu par les lecteurs d'écran ; sans titre, le logo est décoratif. */
  titre?: string;
  /** Cadre serré autour du dessin (en-têtes) plutôt que le carré complet. */
  serre?: boolean;
}

/** Le toit, la lune et le cœur, seuls. */
export function LogoMarque({ className, battement, titre, serre = true }: MarqueProps) {
  return (
    <svg
      viewBox={serre ? "4 4 56 56" : "0 0 64 64"}
      className={className}
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d={TRACE_TOIT}
        fill="none"
        stroke={COULEURS_LOGO.or}
        strokeWidth={EPAISSEUR_TOIT}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={TRACE_OR} fill={COULEURS_LOGO.or} />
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
