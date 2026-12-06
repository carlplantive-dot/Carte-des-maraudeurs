"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Backpack, ChevronRight, Eye, HandHelping, Info, Lock, Package, Phone, Route, type LucideIcon } from "lucide-react";
import Feuille from "@/components/ui/Feuille";
import { COORDINATION_RESERVEE } from "@/data/coordination";
import { type GesteCoordination, lancerGeste } from "@/lib/client/gestes";

const APPELS = [
  { numero: "15", libelle: "Samu" },
  { numero: "112", libelle: "Urgences" },
  { numero: "17", libelle: "Police" },
];

const GESTES_EQUIPES: { geste: GesteCoordination; titre: string; aide: string; icone: LucideIcon; couleur: string; fond: string }[] = [
  { geste: "itineraire", titre: "J’annonce mon itinéraire", aide: "Où vous passez ce soir, en touchant les zones", icone: Route, couleur: "#24577E", fond: "#E5EEF6" },
  { geste: "besoin", titre: "Il manque quelque chose", aide: "Un duvet, un repas, des bras… et où", icone: Backpack, couleur: "#5F4683", fond: "#EFE9F6" },
  { geste: "distribuer", titre: "J’ai des choses à donner", aide: "Soupe, duvets, vêtements en trop", icone: Package, couleur: "#7A5209", fond: "#FBE9C2" },
  { geste: "info", titre: "Une info pour les équipes", aide: "Lieu fermé, travaux, point de rendez-vous…", icone: Info, couleur: "#4A4F57", fond: "#ECEDEF" },
];

function Choix({ icone: Icone, couleur, fond, titre, aide }: { icone: LucideIcon; couleur: string; fond: string; titre: string; aide: string }) {
  return (
    <>
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: fond, color: couleur }}>
        <Icone className="h-[22px] w-[22px]" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16.5px] font-bold leading-tight text-encre">{titre}</span>
        <span className="mt-0.5 text-[14px] leading-snug text-encre-douce">{aide}</span>
      </span>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-encre-pale" aria-hidden />
    </>
  );
}

const LIGNE = "flex min-h-[66px] w-full items-center gap-3 border-b border-sable px-1 py-2 text-left transition-colors hover:bg-creme";

/**
 * Le bouton du milieu de la barre du bas : un seul endroit pour signaler.
 * Le danger d'abord (les secours), puis une personne à aider (tout le
 * monde), puis les gestes des équipes de maraude.
 */
export default function FeuilleSignaler({ onFermer }: { onFermer: () => void }) {
  const chemin = usePathname();
  const router = useRouter();

  const choisir = (geste: GesteCoordination) => {
    onFermer();
    if (chemin === "/coordination") lancerGeste(geste);
    else router.push(`/coordination?geste=${geste}`);
  };

  return (
    <Feuille titre="Que voulez-vous signaler ?" onFermer={onFermer}>
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-coeur-bord bg-coeur-pale p-3">
          <p className="text-[15px] leading-snug text-coeur-fonce">
            <strong>Danger immédiat, malaise, violence ?</strong> Appelez d’abord, puis prévenez les équipes.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {APPELS.map((a) => (
              <a key={a.numero} href={`tel:${a.numero}`} className="flex h-14 flex-col items-center justify-center rounded-xl bg-coeur text-white transition-colors hover:bg-coeur-fonce">
                <span className="flex items-center gap-1.5 font-display text-[20px] font-extrabold leading-none">
                  <Phone className="h-4 w-4" aria-hidden />
                  {a.numero}
                </span>
                <span className="mt-0.5 text-[12.5px] font-semibold text-white/85">{a.libelle}</span>
              </a>
            ))}
          </div>
        </div>

        <div>
          <Link href="/signaler" onClick={onFermer} className={LIGNE}>
            <Choix
              icone={HandHelping}
              couleur="#5F4683"
              fond="#EFE9F6"
              titre="Une personne a besoin d’aide"
              aide="Froid, faim, besoin de parler : une maraude prend le relais"
            />
          </Link>
          <p className="px-1 pb-0.5 pt-3.5 text-[12.5px] font-bold uppercase tracking-[0.1em] text-encre-douce">Équipes de maraude</p>
          {GESTES_EQUIPES.map((g, i) => (
            <button key={g.geste} type="button" onClick={() => choisir(g.geste)} className={`${LIGNE} ${i === GESTES_EQUIPES.length - 1 ? "border-b-0" : ""}`}>
              <Choix icone={g.icone} couleur={g.couleur} fond={g.fond} titre={g.titre} aide={g.aide} />
            </button>
          ))}
        </div>

        {COORDINATION_RESERVEE ? (
          <p className="flex gap-2 text-[13.5px] leading-snug text-encre-douce">
            <Lock className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
            Ni nom ni photo des personnes aidées. Le lieu précis n’est montré qu’aux équipes.
          </p>
        ) : (
          <p className="flex gap-2 text-[13.5px] leading-snug text-encre-douce">
            <Eye className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
            Ni nom ni photo des personnes aidées : les messages aux équipes sont lisibles par tous.
          </p>
        )}
      </div>
    </Feuille>
  );
}
