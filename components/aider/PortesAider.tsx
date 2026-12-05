"use client";

import { useEffect, useState } from "react";
import { Building2, CalendarHeart, Footprints, HandCoins } from "lucide-react";

const PORTES = [
  { id: "maraudes", icone: Footprints, libelle: "Maraudes" },
  { id: "evenement", icone: CalendarHeart, libelle: "Événement" },
  { id: "donner", icone: HandCoins, libelle: "Donner" },
  { id: "organisme", icone: Building2, libelle: "Organisme" },
];

/** Les quatre façons d'aider : chaque tuile mène à sa section, celle à l'écran est en rouge. */
export default function PortesAider() {
  const [active, setActive] = useState(PORTES[0].id);

  useEffect(() => {
    const sections = PORTES.map((p) => document.getElementById(p.id)).filter((s): s is HTMLElement => s !== null);
    const observateur = new IntersectionObserver(
      (entrees) => {
        const visible = entrees.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );
    sections.forEach((s) => observateur.observe(s));
    return () => observateur.disconnect();
  }, []);

  return (
    <nav aria-label="Façons d’aider" className="grid grid-cols-4 gap-2 px-4 pt-5 sm:px-0">
      {PORTES.map((p) => {
        const actif = p.id === active;
        return (
          <a
            key={p.id}
            href={`#${p.id}`}
            aria-current={actif ? "true" : undefined}
            onClick={() => setActive(p.id)}
            className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-[13px] font-bold transition-colors sm:text-[15px] ${
              actif ? "bg-coeur text-white" : "border border-sable bg-papier text-encre hover:border-or"
            }`}
          >
            <p.icone className={`h-[22px] w-[22px] ${actif ? "" : "text-coeur"}`} aria-hidden />
            {p.libelle}
          </a>
        );
      })}
    </nav>
  );
}
