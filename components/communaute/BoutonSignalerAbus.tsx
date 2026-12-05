"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { requete } from "@/lib/client/requete";

interface Props {
  type: "message" | "besoin" | "intention";
  id: string;
  canal?: string;
  /** Appelé une fois le signalement envoyé (pour masquer le contenu chez soi). */
  onSignale?: () => void;
  sombre?: boolean;
  /** Au repos, seulement le drapeau (messagerie). */
  icone?: boolean;
}

/** « Signaler un abus » en deux temps, pour éviter les clics malheureux. */
export default function BoutonSignalerAbus({ type, id, canal, onSignale, sombre, icone }: Props) {
  const [etat, setEtat] = useState<"repos" | "confirmer" | "envoi" | "merci">("repos");
  const couleur = sombre ? "text-white/50 hover:text-white" : "text-encre-pale hover:text-coeur";

  if (etat === "merci") return <span className={`text-xs ${sombre ? "text-white/60" : "text-encre-pale"}`}>Merci, c’est signalé.</span>;

  if (etat === "confirmer" || etat === "envoi") {
    return (
      <span className="inline-flex items-center gap-2 text-xs">
        <span className={sombre ? "text-white/70" : "text-encre-douce"}>Signaler ce contenu ?</span>
        <button
          type="button"
          disabled={etat === "envoi"}
          onClick={async () => {
            setEtat("envoi");
            await requete("/api/signaler-abus", { corps: { type, id, canal } });
            setEtat("merci");
            onSignale?.();
          }}
          className="font-bold text-coeur hover:underline"
        >
          Oui
        </button>
        <button type="button" onClick={() => setEtat("repos")} className={`font-semibold ${couleur}`}>
          Non
        </button>
      </span>
    );
  }

  if (icone) {
    return (
      <button
        type="button"
        onClick={() => setEtat("confirmer")}
        className="-m-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#C4B6AA] transition-colors hover:bg-coeur-pale hover:text-coeur"
        aria-label="Signaler ce message"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden />
      </button>
    );
  }

  return (
    <button type="button" onClick={() => setEtat("confirmer")} className={`inline-flex items-center gap-1 text-xs font-semibold ${couleur}`}>
      <Flag className="h-3 w-3" aria-hidden />
      Signaler
    </button>
  );
}
