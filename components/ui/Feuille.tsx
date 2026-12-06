"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Une feuille qui monte du bas de l'écran (téléphone) ou une fenêtre centrée
 * (ordinateur). `nuit` : la version sombre, pour partir en maraude dehors,
 * le soir, sans être ébloui.
 */
export default function Feuille({
  titre,
  sousTitre,
  onFermer,
  nuit = false,
  pied,
  children,
}: {
  titre: string;
  sousTitre?: React.ReactNode;
  onFermer: () => void;
  nuit?: boolean;
  /** Le bouton principal : toujours visible en bas, sous le pouce, même quand la feuille défile. */
  pied?: React.ReactNode;
  children: React.ReactNode;
}) {
  const panneau = useRef<HTMLDivElement>(null);
  const fermer = useRef(onFermer);
  useEffect(() => {
    fermer.current = onFermer;
  });

  useEffect(() => {
    const avant = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panneau.current?.focus({ preventScroll: true });
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer.current();
    };
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.body.style.overflow = debordement;
      avant?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[1400] flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label={titre}>
      <button type="button" className="absolute inset-0 bg-nuit-profonde/60" onClick={onFermer} aria-label="Fermer" tabIndex={-1} />
      <div
        ref={panneau}
        tabIndex={-1}
        className={`animate-tiroir lg:animate-apparition relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] outline-none lg:rounded-[24px] ${
          nuit ? "bg-nuit-profonde text-white" : "bg-papier text-encre"
        }`}
      >
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 lg:pt-4 ${pied ? "pb-3" : "pb-[calc(16px+env(safe-area-inset-bottom))] lg:pb-5"}`}>
          <span className={`mx-auto mb-1 block h-[5px] w-10 rounded-full lg:hidden ${nuit ? "bg-white/20" : "bg-sable-fonce"}`} aria-hidden />
          <div className="mb-3 flex items-start gap-2">
            <div className="min-w-0 flex-1 pt-2">
              <h2 className={`font-display text-[21px] font-extrabold leading-tight ${nuit ? "text-white" : "text-nuit"}`}>{titre}</h2>
              {sousTitre && <p className={`mt-0.5 text-[14.5px] leading-snug ${nuit ? "text-nuit-texte" : "text-encre-douce"}`}>{sousTitre}</p>}
            </div>
            <button
              type="button"
              onClick={onFermer}
              className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-colors ${
                nuit ? "bg-nuit-claire text-white hover:bg-[#2C3C6A]" : "bg-[#FBF1E1] text-encre hover:bg-creme-fonce"
              }`}
              aria-label="Fermer"
            >
              <X className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            </button>
          </div>
          {children}
        </div>
        {pied && (
          <div
            className={`flex flex-shrink-0 flex-col gap-2 border-t px-4 pb-[calc(14px+env(safe-area-inset-bottom))] pt-3 lg:pb-5 ${
              nuit ? "border-white/10 bg-nuit-profonde" : "border-sable bg-papier"
            }`}
          >
            {pied}
          </div>
        )}
      </div>
    </div>
  );
}
