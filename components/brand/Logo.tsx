import { NOM_APPLI } from "@/lib/marque";

/**
 * Logo de l'application : la maison, les mains et le cœur.
 *
 * Le toit et sa cheminée abritent un cœur rouge, que deux mains ouvertes
 * portent par-dessous. Redessiné en vecteur, sans texte ni cercle, d'après
 * l'icône de l'association. Toit et mains dorés (plus clairs sur le bleu
 * nuit), cœur toujours rouge.
 * Les icônes de l'application (scripts/generate-icons.mjs) et l'image de
 * partage (scripts/generate-og-image.mjs) lisent les tracés dans ce fichier.
 */

/** Le toit : un trait épais, de l'avant-toit gauche au faîte puis à droite. */
const TRACE_TOIT = "M7 29 32 8l25 21";
const EPAISSEUR_TOIT = 5;

/** La cheminée, sur le versant droit. */
const TRACE_CHEMINEE = "M44.4 9.6h5.8v12.6l-5.8-4.6z";

/** La main gauche : les doigts le long du mur, puis le pouce (la droite en est le miroir). */
const TRACE_DOIGTS =
  "M9.6 31.6C7.2 32.4 6.2 36 6.6 40 7.4 48 12.5 54.5 21 57.2c3.5 1.1 7 1.6 10 1.6v-2C25 56 18.5 52.5 14.8 46c-2-3.6-2.6-8.5-2.4-12 .1-1.6-1.2-2.8-2.8-2.4z";
const TRACE_POUCE = "M14.2 38.4c1.4-1 3.2-.6 4.2.6 3.1 4 7.1 9 12.6 12.8v3.4c-7-2.2-13-7.7-16.8-13.4-.8-1.2-.8-2.6 0-3.4z";

/** Le cœur, sous le toit, porté par les mains. */
const TRACE_COEUR =
  "M32 46C22 39 18 33.5 18 28.5c0-4 3-7 6.8-7 3.2 0 5.6 1.9 7.2 4.5 1.6-2.6 4-4.5 7.2-4.5 3.8 0 6.8 3 6.8 7 0 5-4 10.5-14 17.5z";

/** Le miroir de la main gauche, pour la main droite (repère 64 × 64). */
const MIROIR = "matrix(-1 0 0 1 64 0)";

export const COULEURS_LOGO = {
  or: "#EEBA4A",
  ocre: "#D29A3E",
  nuit: "#15203B",
  coeur: "#C9242C",
  encre: "#39302E",
} as const;

/** Le fond sur lequel le logo est posé. */
export type FondLogo = "nuit" | "clair";

interface MarqueProps {
  className?: string;
  /** Or clair sur la nuit, ocre sur un fond clair. */
  fond?: FondLogo;
  /** Le cœur bat doucement (désactivé si l'utilisateur réduit les animations). */
  battement?: boolean;
  /** Nom lu par les lecteurs d'écran ; sans titre, le logo est décoratif. */
  titre?: string;
  /** Cadre serré autour du dessin (en-têtes) plutôt que le carré complet. */
  serre?: boolean;
}

/** La maison, les mains et le cœur, seuls. */
export function LogoMarque({ className, fond = "clair", battement, titre, serre = true }: MarqueProps) {
  const or = fond === "nuit" ? COULEURS_LOGO.or : COULEURS_LOGO.ocre;
  return (
    <svg
      viewBox={serre ? "4 4 56 56" : "0 0 64 64"}
      className={className}
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={TRACE_TOIT} fill="none" stroke={or} strokeWidth={EPAISSEUR_TOIT} strokeLinecap="round" strokeLinejoin="round" />
      <g fill={or}>
        <path d={TRACE_CHEMINEE} />
        <path d={TRACE_DOIGTS} />
        <path d={TRACE_POUCE} />
        <g transform={MIROIR}>
          <path d={TRACE_DOIGTS} />
          <path d={TRACE_POUCE} />
        </g>
      </g>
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
