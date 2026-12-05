"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMarque } from "@/components/brand/Logo";
import Toits from "@/components/brand/Toits";

const COLONNES = [
  {
    titre: "Trouver",
    liens: [
      { href: "/aide", libelle: "Trouver une aide" },
      { href: "/carte", libelle: "La carte et la liste" },
      { href: "/horaires", libelle: "Horaires des maraudes" },
      { href: "/contacts", libelle: "Organismes à contacter" },
      { href: "/commerces", libelle: "Commerces au grand cœur" },
    ],
  },
  {
    titre: "Agir",
    liens: [
      { href: "/aider", libelle: "Je veux aider" },
      { href: "/evenements", libelle: "Les événements à venir" },
      { href: "/signaler", libelle: "Signaler un besoin" },
      { href: "/echanges", libelle: "Les canaux des acteurs" },
    ],
  },
  {
    titre: "Veiller ensemble",
    liens: [
      { href: "/paroisses", libelle: "Les paroisses" },
      { href: "/prieres", libelle: "Déposer une intention" },
      { href: "/charte", libelle: "Charte & confidentialité" },
    ],
  },
];

export default function PiedDePage() {
  const chemin = usePathname() ?? "/";
  // La carte et la messagerie occupent tout l'écran ; la modération a sa propre mise en page.
  if (chemin.startsWith("/carte") || chemin.startsWith("/admin") || chemin.startsWith("/echanges")) return null;

  return (
    <div className="mt-2">
      <Toits couleur="#15203B" />
      <footer className="bg-nuit text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pb-8 pt-2.5 sm:px-6 lg:grid-cols-[1.1fr_2fr] lg:gap-10 lg:pb-12">
          <div>
            <Link href="/" aria-label="Cœur de Paris, accueil" className="inline-flex items-center gap-2.5">
              <LogoMarque className="h-[34px] w-[34px]" fond="nuit" />
              <span className="font-display text-xl font-bold tracking-[-0.01em]">Cœur de Paris</span>
            </Link>
            <div className="mt-4 flex flex-wrap gap-2">
              {["115", "15", "112"].map((n) => (
                <a
                  key={n}
                  href={`tel:${n}`}
                  className="inline-flex h-[34px] items-center rounded-full bg-coeur px-3.5 text-sm font-bold text-white hover:bg-coeur-fonce"
                  aria-label={`Appeler le ${n}`}
                >
                  {n}
                </a>
              ))}
            </div>
          </div>

          <nav className="grid grid-cols-2 gap-x-4 gap-y-[22px] sm:grid-cols-3" aria-label="Plan du site">
            {COLONNES.map((c) => (
              <div key={c.titre} className="flex flex-col gap-2.5">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-or-vif">{c.titre}</p>
                <ul className="flex flex-col gap-2.5">
                  {c.liens.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-[15px] text-nuit-lien hover:text-white hover:underline">
                        {l.libelle}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <p className="border-t border-white/15 pt-4 text-[13px] leading-relaxed text-nuit-doux lg:col-span-2">
            Chaque hiver, Cœur de Paris organise le{" "}
            <Link href="/noel" className="font-bold text-or-vif hover:underline">
              Noël des sans-abris
            </Link>
            .<br />
            Données : guide Solidarité de la Ville de Paris, diocèse de Paris, Soliguide et associations · Fond de carte © contributeurs OpenStreetMap ·{" "}
            <Link href="/admin" className="hover:text-white hover:underline">
              Modération
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
