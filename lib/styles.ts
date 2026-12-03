/** Classes partagées (boutons, champs, cartes) — une seule source pour l'apparence. */

const BOUTON =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const BOUTON_COEUR = `${BOUTON} bg-coeur px-5 py-3 text-[15px] text-white shadow-chaude hover:bg-coeur-fonce`;
export const BOUTON_OR = `${BOUTON} bg-or px-5 py-3 text-[15px] text-encre shadow-douce hover:bg-or-vif`;
export const BOUTON_CONTOUR = `${BOUTON} border border-sable-fonce bg-papier px-5 py-3 text-[15px] text-encre hover:border-or hover:bg-or-pale`;
export const BOUTON_NUIT = `${BOUTON} bg-nuit px-5 py-3 text-[15px] text-white hover:bg-nuit-claire`;
export const BOUTON_PETIT =
  "inline-flex items-center gap-1.5 rounded-full border border-sable bg-papier px-3 py-1.5 text-sm font-semibold text-encre-douce transition-colors hover:border-or hover:text-encre disabled:opacity-60";

export const CHAMP =
  "w-full rounded-xl border border-sable-fonce bg-papier px-3.5 py-2.5 text-[15px] text-encre shadow-[inset_0_1px_2px_rgb(57_48_46/0.04)] placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";
export const ETIQUETTE = "mb-1.5 block text-sm font-semibold text-encre";
export const AIDE = "mt-1 text-xs leading-relaxed text-encre-pale";

export const CARTE = "rounded-3xl border border-sable bg-papier shadow-douce";

/** Puce de sélection (filtres, choix multiples). */
export function puce(actif: boolean): string {
  return [
    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
    actif
      ? "border-encre bg-encre text-white"
      : "border-sable-fonce bg-papier text-encre-douce hover:border-or hover:text-encre",
  ].join(" ");
}
