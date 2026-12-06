"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, House, HeartHandshake, Menu, MessagesSquare, Phone, Plus, Search, X } from "lucide-react";
import { LogoEnLigne, LogoMarque } from "@/components/brand/Logo";
import FeuilleSignaler from "@/components/layout/FeuilleSignaler";
import { MENU_PRINCIPAL, PORTES, Section, SECTIONS } from "@/components/layout/sections";

function estActif(chemin: string, href: string) {
  return href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`);
}

function sectionActive(chemin: string, s: Section) {
  return [s.href, ...(s.aussi ?? [])].some((h) => estActif(chemin, h));
}

/** Sur téléphone, la barre du haut porte le titre de la page (le logo reste, cliquable, à gauche). */
const TITRES_TELEPHONE: { prefixe: string; titre: string; sous?: string }[] = [
  { prefixe: "/carte", titre: "Carte des veilleurs", sous: "Lieux, maraudes, paroisses, commerces" },
  { prefixe: "/aide", titre: "Trouver une aide", sous: "Deux questions, puis la carte" },
  { prefixe: "/horaires", titre: "Horaires", sous: "Le programme de la semaine" },
  { prefixe: "/echanges", titre: "Échanger", sous: "Mes canaux de conversation" },
  { prefixe: "/coordination", titre: "Coordination solidaire", sous: "Les maraudes du quartier, en direct" },
  { prefixe: "/evenements", titre: "Événements", sous: "Les rendez-vous du quartier" },
  { prefixe: "/noel", titre: "Événements", sous: "Le Noël des sans-abris" },
  { prefixe: "/signaler", titre: "Signaler un besoin" },
  { prefixe: "/aider", titre: "Je veux aider", sous: "Le quartier a besoin de vous" },
  { prefixe: "/paroisses", titre: "Paroisses", sous: "Les paroisses du cœur de Paris" },
  { prefixe: "/prieres", titre: "Prières", sous: "Déposer une intention" },
  { prefixe: "/commerces", titre: "Commerces", sous: "Les commerces au grand cœur" },
  { prefixe: "/contacts", titre: "Contacts", sous: "Les organismes à contacter" },
  { prefixe: "/charte", titre: "Charte", sous: "Charte & confidentialité" },
  { prefixe: "/espace-maraudes", titre: "Espace maraudes" },
  { prefixe: "/action", titre: "Fiche", sous: "Cœur de Paris" },
];

export default function Navigation() {
  const chemin = usePathname() ?? "/";
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [signalerOuvert, setSignalerOuvert] = useState(false);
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
          <Link href="/" aria-label="Cœur de Paris, accueil" className={`flex-shrink-0 rounded-xl ${titrePage ? "hidden lg:block" : ""}`}>
            <LogoEnLigne fond="nuit" />
          </Link>
          {titrePage && (
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <Link href="/" aria-label="Cœur de Paris, accueil" className="flex-shrink-0 rounded-xl">
                <LogoMarque className="h-8 w-8" fond="nuit" />
              </Link>
              <p className="flex min-w-0 flex-col" aria-hidden>
                <span className="truncate font-display text-[19px] font-bold leading-tight tracking-[-0.01em]">{titrePage.titre}</span>
                {titrePage.sous && <span className="truncate text-[12px] leading-tight text-white/65">{titrePage.sous}</span>}
              </p>
            </div>
          )}

          <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
            {MENU_PRINCIPAL.map((s) => {
              const actif = sectionActive(chemin, s);
              const principal = s.href === "/aide";
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={actif ? "page" : undefined}
                  className={[
                    "inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[15.5px] transition-colors",
                    actif ? "bg-white/15 font-bold text-white" : "font-semibold text-white hover:bg-white/10",
                  ].join(" ")}
                >
                  {principal && <s.icone className="h-5 w-5" aria-hidden />}
                  {s.titre}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMenuOuvert(true)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[15.5px] font-semibold text-white transition-colors hover:bg-white/10"
              aria-expanded={menuOuvert}
              aria-controls="menu-principal"
            >
              <Menu className="h-5 w-5" aria-hidden />
              Tout voir
            </button>
          </nav>

          <div className="hidden flex-shrink-0 items-center gap-2 lg:flex">
            <Link
              href="/coordination"
              aria-current={estActif(chemin, "/coordination") ? "page" : undefined}
              className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[15.5px] transition-colors ${
                estActif(chemin, "/coordination") ? "bg-white/15 font-bold text-white" : "font-semibold text-white hover:bg-white/10"
              }`}
            >
              <HeartHandshake className="h-5 w-5 text-or" aria-hidden />
              Coordination
            </Link>
            <button
              type="button"
              onClick={() => setSignalerOuvert(true)}
              aria-haspopup="dialog"
              aria-expanded={signalerOuvert}
              className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-or pl-3.5 pr-[18px] text-[15.5px] font-bold text-nuit transition-colors hover:bg-or-vif"
            >
              <Plus className="h-5 w-5" strokeWidth={2.6} aria-hidden />
              Signaler
            </button>
          </div>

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

      {/* ── Barre d'onglets (mobile) : « Signaler » au centre ──────────── */}
      <nav
        className={`safe-bottom fixed inset-x-0 bottom-0 z-[1100] border-t lg:hidden ${accueil ? "border-[#22304F] bg-[#0B1428]" : "border-nuit-claire bg-nuit"}`}
        aria-label="Navigation rapide"
      >
        <div className="mx-auto grid h-[68px] max-w-md grid-cols-5 items-end px-1 pb-2">
          <Onglet href="/" libelle="Accueil" actif={estActif(chemin, "/")} icone={<House className="h-5 w-5" />} />
          <Onglet
            href="/carte"
            libelle="Trouver"
            actif={estActif(chemin, "/carte") || estActif(chemin, "/aide")}
            icone={<Search className="h-5 w-5" />}
          />
          <button
            type="button"
            onClick={() => setSignalerOuvert(true)}
            aria-haspopup="dialog"
            aria-expanded={signalerOuvert}
            className="group flex flex-col items-center gap-1 whitespace-nowrap text-[11.5px] font-bold text-white"
          >
            <span
              className={`-mt-[26px] flex h-14 w-14 items-center justify-center rounded-full border-4 bg-or text-nuit shadow-[0_10px_24px_-12px_rgb(238_186_74/0.6)] transition-transform group-active:scale-95 ${
                accueil ? "border-[#0B1428]" : "border-nuit"
              }`}
            >
              <Plus className="h-[26px] w-[26px]" strokeWidth={2.6} aria-hidden />
            </span>
            Signaler
          </button>
          <Onglet
            href="/coordination"
            libelle="Coordination"
            actif={estActif(chemin, "/coordination")}
            icone={<HeartHandshake className="h-5 w-5" />}
          />
          <Onglet href="/echanges" libelle="Échanger" actif={estActif(chemin, "/echanges")} icone={<MessagesSquare className="h-5 w-5" />} />
        </div>
      </nav>

      {signalerOuvert && <FeuilleSignaler onFermer={() => setSignalerOuvert(false)} />}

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

            <div className="grid grid-cols-2 gap-2 px-5 pt-5">
              <Link
                href={PORTES.trouver.href}
                onClick={fermer}
                className="flex items-center gap-2 rounded-2xl bg-or px-4 py-3 text-sm font-bold text-encre"
              >
                <PORTES.trouver.icone className="h-4 w-4 flex-shrink-0" aria-hidden />
                {PORTES.trouver.titre}
              </Link>
              <Link
                href={PORTES.aider.href}
                onClick={fermer}
                className="flex items-center gap-2 rounded-2xl bg-coeur px-4 py-3 text-sm font-bold text-white"
              >
                <PORTES.aider.icone className="h-4 w-4 flex-shrink-0" aria-hidden />
                {PORTES.aider.titre}
              </Link>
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
