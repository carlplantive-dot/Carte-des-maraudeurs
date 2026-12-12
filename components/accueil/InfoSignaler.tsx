"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Send } from "lucide-react";
import Feuille from "@/components/ui/Feuille";
import { EXEMPLES_INQUIETANTE } from "@/data/samuSocial";

const SITUATIONS: { n: string; fond: string; titre: string; texte: string }[] = [
  { n: "112", fond: "bg-coeur text-white", titre: "Danger pour sa vie", texte: "Appelez tout de suite, restez près d’elle." },
  { n: "115", fond: "bg-nuit text-white", titre: "Abri pour ce soir", texte: "Appelez avec elle, si elle le souhaite." },
  { n: "", fond: "bg-[#F1EEFA] text-[#5B3FB0]", titre: "Préoccupant, pas d’urgence vitale", texte: "Signalez : appel au SIAO ou bilan écrit." },
];

/**
 * Le petit « i » de la tuile « Signaler une situation inquiétante » : ce
 * que c'est, et ce qui la distingue d'un appel au 112 ou au 115.
 */
export default function InfoSignaler() {
  const [ouverte, setOuverte] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOuverte(true)}
        aria-label="Une situation inquiétante, c’est quoi ?"
        className="absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center rounded-full"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-[#CFC5F3] transition-colors hover:bg-[#F6F3FE]">
          <Info className="h-5 w-5 text-[#6B48C8]" strokeWidth={2.4} aria-hidden />
        </span>
      </button>
      {ouverte && (
        <Feuille
          titre="Une situation inquiétante, c’est quoi ?"
          onFermer={() => setOuverte(false)}
          pied={
            <Link
              href="/coordination/samu-social"
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-nuit font-display text-[17px] font-extrabold text-white transition-colors hover:bg-nuit-claire"
            >
              <Send className="h-5 w-5 text-or" aria-hidden /> Signaler cette situation
            </Link>
          }
        >
          <div className="flex flex-col pb-1 text-nuit">
            <p className="text-[15px] leading-snug text-[#3A4150]">
              Une personne à la rue qui vous préoccupe, <strong className="text-nuit">sans danger immédiat pour sa vie</strong>. Le Samu social transmet votre
              signalement à ses équipes, pour qu’elles puissent aller la voir.
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {EXEMPLES_INQUIETANTE.map((c) => (
                <li key={c} className="rounded-full bg-[#F1F2F4] px-3 py-1.5 text-[13.5px] font-semibold">
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#6B7280]">Quoi faire, selon la situation</p>
            <ul className="mt-2 overflow-hidden rounded-[18px] bg-white ring-1 ring-[#E4E6EB]">
              {SITUATIONS.map((s) => {
                const contenu = (
                  <>
                    <span className={`flex h-11 w-14 flex-shrink-0 items-center justify-center rounded-xl font-display text-[18px] font-extrabold ${s.fond}`}>
                      {s.n || <Send className="h-5 w-5" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold leading-tight">{s.titre}</span>
                      <span className="block text-[13.5px] leading-snug text-[#4B5263]">{s.texte}</span>
                    </span>
                  </>
                );
                return (
                  <li key={s.titre} className="border-b border-[#EEF0F3] last:border-b-0">
                    {s.n ? (
                      <a href={`tel:${s.n}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-[#F6F7F9]">
                        {contenu}
                      </a>
                    ) : (
                      <span className="flex items-center gap-3 px-3 py-2.5">{contenu}</span>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[15px] font-bold">Dans le doute, signalez.</p>
          </div>
        </Feuille>
      )}
    </>
  );
}
