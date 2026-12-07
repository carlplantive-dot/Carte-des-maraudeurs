"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, House, HeartHandshake, Map, Menu, Phone, X } from "lucide-react";
import { LogoEnLigne, LogoMarque } from "@/components/brand/Logo";
import { MENU_PRINCIPAL, Section, SECTIONS } from "@/components/layout/sections";
import { NOM_APPLI } from "@/lib/marque";

function estActif(chemin: string, href: string) {
  return href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`);
}

function sectionActive(chemin: string, s: Section) {
  return [s.href, ...(s.aussi ?? [])].some((h) => estActif(chemin, h));
}

/** Sur téléphone, la barre du haut porte le titre de la page (le logo reste, cliquable, à gauche). */
const TITRES_TELEPHONE: { prefixe: string; titre: string; sous?: string }[] = [
  { prefixe: "/carte", titre: "Carte", sous: "Lieux d’accueil, paroisses, commerces" },
  { prefixe: "/aide", titre: "Trouver une aide", sous: "Deux questions, puis la carte" },
  { prefixe: "/programme", titre: "Programme des maraudes", sous: "Qui part quand, et d’où" },
  { prefixe: "/coordination", titre: "Coordination", sous: "Les maraudes du quartier, en direct" },
  { prefixe: "/contacts", titre: "Contacts", sous: "Les organismes à contacter" },
  { prefixe: "/charte", titre: "Charte", sous: "Charte & confidentialité" },
  { prefixe: "/action", titre: "Fiche", sous: NOM_APPLI },
];

export default function Navigation() {
  const chemin = usePathname() ?? "/";
  const [menuOuvert, setMenuOuvert] = useState(false);
  const boutonFermer = useRef<HTMLButtonElement>(null);
  const fermer = () => setMenuOuvert(false);

  useEffect(() => {
    if (!menuOuvert) return;
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    boutonFermer.current?.focus();
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOuvert(false);
    };
    window.addEventListener("keydown", surTouche);
    return () => {
      document.body.style.overflow = precedent;
      window.removeEventListener("keydown", surTouche);
    };
  }, [menuOuvert]);

  if (chemin.startsWith("/admin")) return null;
  const titrePage = TITRES_TELEPHONE.find((t) => estActif(chemin, t.prefixe));
  // La barre du bas est bleu nuit partout ; sur l'accueil, la nuit plus profonde des toits.
  const accueil = chemin === "/";

  return (
    <>
      {/* ── En-tête bleu nuit ───────────────────────────────────────────── */}
      <header className="sticky top-0 z-[1200] bg-nuit pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:gap-6 lg:px-7">
          <Link href="/" aria-label={`${NOM_APPLI}, accueil`} className={`flex-shrink-0 rounded-xl ${titrePage ? "hidden lg:block" : ""}`}>
            <LogoEnLigne fond="nuit" />
          </Link>
          {titrePage && (
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <Link href="/" aria-label={`${NOM_APPLI}, accueil`} className="flex-shrink-0 rounded-xl">
                <LogoMarque className="h-8 w-8" fond="nuit" />
              </Link>
              <p className="flex min-w-0 flex-col" aria-hidden>
                <span className="truncate font-display text-[19px] font-bold leading-tight tracking-[-0.01em]">{titrePage.titre}</span>
                {titrePage.sous && <span className="truncate text-[12px] leading-tight text-white/65">{titrePage.sous}</span>}
              </p>
            </div>
          )}

          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {MENU_PRINCIPAL.map((s) => {
              const actif = sectionActive(chemin, s);
              const principal = s.href === "/aide";
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={actif ? "page" : undefined}
                  className={[
                    "inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[15.5px] transition-colors",
                    principal
                      ? "bg-or font-bold text-nuit hover:bg-or-vif"
                      : actif
                        ? "bg-white/15 font-bold text-white"
                        : "font-semibold text-white hover:bg-white/10",
                  ].join(" ")}
                >
                  <s.icone className={`h-5 w-5 ${principal ? "" : actif ? "text-or" : "text-white/70"}`} aria-hidden />
                  {principal ? s.long : s.titre}
                </Link>
              );
            })}
            <Link
              href="/contacts"
              aria-current={estActif(chemin, "/contacts") ? "page" : undefined}
              className={`inline-flex h-11 items-center whitespace-nowrap rounded-full px-4 text-[15.5px] transition-colors ${
                estActif(chemin, "/contacts") ? "bg-white/15 font-bold text-white" : "font-semibold text-white hover:bg-white/10"
              }`}
            >
              Contacts
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMenuOuvert(true)}
            className="ml-auto inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10 lg:hidden"
            aria-expanded={menuOuvert}
            aria-controls="menu-principal"
          >
            <Menu className="h-5 w-5" aria-hidden />
            <span className="sr-only">Ouvrir le menu</span>
          </button>
        </div>
      </header>

      {/* ── Barre d'onglets (mobile) : l'accueil et les trois rubriques ──
          « Trouver une aide » se lance depuis l'accueil (et le menu) ; ses
          réponses mènent à la carte, d'où l'onglet Carte allumé sur /aide. */}
      <nav
        className={`safe-bottom fixed inset-x-0 bottom-0 z-[1100] border-t lg:hidden ${accueil ? "border-[#22304F] bg-[#0B1428]" : "border-nuit-claire bg-nuit"}`}
        aria-label="Navigation rapide"
      >
        <div className="mx-auto grid h-[68px] max-w-md grid-cols-4 items-end px-2 pb-2">
          <Onglet href="/" libelle="Accueil" actif={estActif(chemin, "/")} icone={<House className="h-[22px] w-[22px]" />} />
          <Onglet
            href="/carte"
            libelle="Carte"
            actif={estActif(chemin, "/carte") || estActif(chemin, "/aide") || estActif(chemin, "/action")}
            icone={<Map className="h-[22px] w-[22px]" />}
          />
          <Onglet
            href="/coordination"
            libelle="Coordination"
            actif={estActif(chemin, "/coordination")}
            icone={<HeartHandshake className="h-[22px] w-[22px]" />}
          />
          <Onglet href="/programme" libelle="Programme" actif={estActif(chemin, "/programme")} icone={<CalendarDays className="h-[22px] w-[22px]" />} />
        </div>
      </nav>

      {/* ── Menu complet ───────────────────────────────────────────────── */}
      {menuOuvert && (
        <div className="fixed inset-0 z-[1300]" role="dialog" aria-modal="true" aria-label="Menu" id="menu-principal">
          <button type="button" className="absolute inset-0 bg-nuit/50 backdrop-blur-[2px]" onClick={fermer} aria-label="Fermer le menu" tabIndex={-1} />
          <div className="animate-apparition absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-creme shadow-2xl">
            <div className="flex items-center justify-between bg-nuit px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
              <LogoEnLigne fond="nuit" />
              <button
                ref={boutonFermer}
                type="button"
                onClick={fermer}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden />
                <span className="sr-only">Fermer le menu</span>
              </button>
            </div>

            <ul className="flex flex-col gap-1 px-3 py-4">
              {SECTIONS.map((s) => {
                const actif = sectionActive(chemin, s);
                const IconeSection = s.icone;
                return (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      onClick={fermer}
                      aria-current={actif ? "page" : undefined}
                      className={`flex items-start gap-3 rounded-2xl px-3 py-3 transition-colors ${actif ? "bg-or-pale" : "hover:bg-creme-fonce"}`}
                    >
                      <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-papier text-coeur shadow-douce">
                        <IconeSection className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display font-bold text-encre">{s.long}</span>
                        <span className="block text-sm leading-snug text-encre-douce">{s.description}</span>
                      </span>
                      <ArrowRight className="ml-auto mt-3 h-4 w-4 flex-shrink-0 text-encre-pale" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto bg-nuit px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-or-vif">Numéros d’urgence</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { n: "115", t: "Mise à l’abri" },
                  { n: "15", t: "Urgence médicale" },
                  { n: "112", t: "Tout téléphone" },
                ].map((u) => (
                  <a key={u.n} href={`tel:${u.n}`} className="rounded-xl bg-coeur px-2 py-2 text-center hover:bg-coeur-fonce">
                    <span className="flex items-center justify-center gap-1 text-lg font-bold">
                      <Phone className="h-3.5 w-3.5" aria-hidden />
                      {u.n}
                    </span>
                    <span className="block text-[11px] text-white/85">{u.t}</span>
                  </a>
                ))}
              </div>
              <div className="mt-4 flex gap-4 text-xs text-nuit-doux">
                <Link href="/charte" onClick={fermer} className="hover:text-white">
                  Charte & confidentialité
                </Link>
                <Link href="/admin" onClick={fermer} className="hover:text-white">
                  Modération
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Onglet({ href, libelle, actif, icone }: { href: string; libelle: string; actif: boolean; icone: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={`flex flex-col items-center gap-1 whitespace-nowrap text-[11.5px] tracking-[-0.01em] transition-colors ${
        actif ? "font-bold text-white" : "font-semibold text-nuit-doux hover:text-white"
      }`}
    >
      <span aria-hidden className={actif ? "text-or" : undefined}>
        {icone}
      </span>
      {libelle}
    </Link>
  );
}
