"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Partager la fiche : la feuille de partage du téléphone, sinon le lien copié. */
export default function BoutonPartager({ titre, className = "" }: { titre: string; className?: string }) {
  const [copie, setCopie] = useState(false);

  const partager = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: titre, url });
        return;
      } catch (e) {
        // Partage annulé par la personne : rien à faire.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      window.setTimeout(() => setCopie(false), 2500);
    } catch {
      window.prompt("Copiez le lien de la fiche :", url);
    }
  };

  return (
    <button
      type="button"
      onClick={partager}
      className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-encre-douce transition-colors hover:bg-creme-fonce hover:text-encre ${
        copie ? "px-3.5 text-sm font-bold text-sauge-fonce" : "w-11"
      } ${className}`}
      aria-label={copie ? "Lien copié" : "Partager la fiche"}
    >
      {copie ? (
        <>
          <Check className="h-4 w-4" aria-hidden />
          Lien copié
        </>
      ) : (
        <Share2 className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}
