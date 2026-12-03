"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";

const COLONNES = [
  {
    titre: "Trouver",
    liens: [
      { href: "/carte", libelle: "La carte des initiatives" },
      { href: "/horaires", libelle: "Horaires des maraudes" },
      { href: "/contacts", libelle: "Organismes à contacter" },
      { href: "/commerces", libelle: "Commerces au grand cœur" },
      { href: "/aide", libelle: "J’ai besoin d’aide" },
    ],
  },
  {
    titre: "Agir",
    liens: [
      { href: "/aider", libelle: "Je veux aider" },
      { href: "/signaler", libelle: "Signaler un besoin" },
      { href: "/echanges", libelle: "Le canal des acteurs" },
      { href: "/noel", libelle: "Le Noël des sans-abris" },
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
  if (chemin.startsWith("/carte") || chemin.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-sable bg-creme-fonce">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <LogoMarque className="h-12 w-auto" />
            <span className="font-display text-2xl font-semibold">Cœur de Paris</span>
          </Link>
          <p className="mt-4 max-w-sm font-display text-lg italic leading-snug text-encre">
            « Au cœur de Paris, des portes ouvertes, des mains tendues, des cœurs qui veillent. »
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-encre-douce">
            Associations, maraudeurs, commerçants, paroisses et voisins du Châtelet, des Halles, du Marais et des îles,
            réunis pour que personne ne reste seul dans la rue.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {["115", "15", "112"].map((n) => (
              <a
                key={n}
                href={`tel:${n}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-coeur px-3 py-1.5 text-sm font-bold text-white hover:bg-coeur-fonce"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden />
                {n}
              </a>
            ))}
          </div>
        </div>

        <nav className="grid grid-cols-2 gap-8 sm:grid-cols-3" aria-label="Plan du site">
          {COLONNES.map((c) => (
            <div key={c.titre}>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-or-fonce">{c.titre}</p>
              <ul className="mt-3 space-y-2">
                {c.liens.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[15px] text-encre-douce hover:text-coeur">
                      {l.libelle}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-sable">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs leading-relaxed text-encre-pale sm:flex-row sm:justify-between sm:px-6">
          <p>
            Chaque hiver, Cœur de Paris organise le <Link href="/noel" className="font-semibold text-or-fonce hover:underline">Noël des sans-abris</Link>.
          </p>
          <p>
            Données : diocèse de Paris et associations · Fond de carte © contributeurs OpenStreetMap ·{" "}
            <Link href="/admin" className="hover:text-encre">
              Modération
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
