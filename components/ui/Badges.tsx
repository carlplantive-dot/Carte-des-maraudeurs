import { Snowflake, Star } from "lucide-react";

export function BadgeEnCours({ libelle = "En ce moment" }: { libelle?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sauge-pale px-2 py-0.5 text-xs font-bold text-sauge">
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sauge opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sauge" />
      </span>
      {libelle}
    </span>
  );
}

export function BadgeBientot({ libelle = "Bientôt" }: { libelle?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-or-pale px-2 py-0.5 text-xs font-bold text-or-fonce ring-1 ring-or/40">
      {libelle}
    </span>
  );
}

export function BadgeSaison({ libelle }: { libelle: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF1F8] px-2 py-0.5 text-xs font-semibold text-[#2F6E9E]">
      <Snowflake className="h-3 w-3" aria-hidden />
      {libelle}
    </span>
  );
}

export function BadgeExemple() {
  return (
    <span
      className="inline-flex items-center rounded-full border border-dashed border-encre-pale px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-encre-pale"
      title="Fiche d’illustration, à remplacer par un vrai partenaire"
    >
      Exemple
    </span>
  );
}

/** Lieu d'accueil clé du quartier (fiche détaillée). */
export function BadgeLieuCle() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-[#E6F2EF] px-2 py-0.5 text-[11px] font-bold text-[#2F6F66]"
      title="Lieu d’accueil clé du quartier, fiche détaillée"
    >
      <Star className="h-3 w-3 fill-current" aria-hidden />
      Lieu clé
    </span>
  );
}
