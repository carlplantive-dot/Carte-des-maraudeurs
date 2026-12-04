"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, House, Map, Megaphone, Menu, MessagesSquare, Phone, X } from "lucide-react";
import { LogoEnLigne, LogoMarque } from "@/components/brand/Logo";
import { MENU_PRINCIPAL, PORTES, Section, SECTIONS } from "@/components/layout/sections";

function estActif(chemin: string, href: string) {
  return href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`);
}

function sectionActive(chemin: string, s: Section) {
  return [s.href, ...(s.aussi ?? [])].some((h) => estActif(chemin, h));
}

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

  return (
    <>
      {/* ── En-tête ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-[1200] border-b border-sable/80 bg-creme/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Cœur de Paris — accueil" className="rounded-xl">
            <LogoEnLigne />
          </Link>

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
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[15px] font-semibold transition-colors xl:px-3.5",
                    actif ? "bg-or-pale text-encre" : "text-encre-douce hover:bg-creme-fonce hover:text-encre",
                    principal && !actif ? "text-encre" : "",
                  ].join(" ")}
                >
                  {principal && <s.icone className="h-4 w-4 text-or-fonce" aria-hidden />}
                  {s.titre}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMenuOuvert(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[15px] font-semibold text-encre-douce transition-colors hover:bg-creme-fonce hover:text-encre xl:px-3.5"
              aria-expanded={menuOuvert}
              aria-controls="menu-principal"
            >
              <Menu className="h-4 w-4" aria-hidden />
              Tout voir
            </button>
          </nav>

          <Link
            href="/signaler"
            className="ml-auto hidden items-center gap-2 whitespace-nowrap rounded-full bg-coeur px-4 py-2.5 text-sm font-bold text-white shadow-chaude transition-colors hover:bg-coeur-fonce sm:inline-flex lg:ml-2"
          >
            <Megaphone className="h-4 w-4" aria-hidden />
            <span className="lg:hidden xl:inline">Signaler un besoin</span>
            <span className="hidden lg:inline xl:hidden">Signaler</span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOuvert(true)}
            className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-sable bg-papier text-encre shadow-douce sm:ml-0 lg:hidden"
            aria-expanded={menuOuvert}
            aria-controls="menu-principal"
          >
            <Menu className="h-5 w-5" aria-hidden />
            <span className="sr-only">Ouvrir le menu</span>
          </button>
        </div>
      </header>

      {/* ── Barre d'onglets (mobile) ───────────────────────────────────── */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-[1100] border-t border-sable bg-papier/95 backdrop-blur-md lg:hidden"
        aria-label="Navigation rapide"
      >
        <div className="mx-auto grid h-[4.25rem] max-w-md grid-cols-5 items-stretch px-1">
          <Onglet href="/" libelle="Accueil" actif={estActif(chemin, "/")} icone={<House className="h-5 w-5" />} />
          <Onglet href="/carte" libelle="Carte" actif={estActif(chemin, "/carte")} icone={<Map className="h-5 w-5" />} />
          <Link
            href="/signaler"
            className="group flex flex-col items-center justify-end pb-2 text-[11px] font-bold text-coeur"
            aria-current={estActif(chemin, "/signaler") ? "page" : undefined}
          >
            <span className="-mt-5 mb-1 flex h-14 w-14 items-center justify-center rounded-full border-4 border-papier bg-coeur text-white shadow-chaude transition-transform group-active:scale-95">
              <Megaphone className="h-6 w-6" aria-hidden />
            </span>
            Signaler
          </Link>
          <Onglet
            href="/echanges"
            libelle="Échanges"
            actif={estActif(chemin, "/echanges")}
            icone={<MessagesSquare className="h-5 w-5" />}
          />
          <button
            type="button"
            onClick={() => setMenuOuvert(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-encre-douce"
            aria-expanded={menuOuvert}
            aria-controls="menu-principal"
          >
            <Menu className="h-5 w-5" aria-hidden />
            Tout voir
          </button>
        </div>
      </nav>

      {/* ── Menu complet ───────────────────────────────────────────────── */}
      {menuOuvert && (
        <div className="fixed inset-0 z-[1300]" role="dialog" aria-modal="true" aria-label="Menu" id="menu-principal">
          <button type="button" className="absolute inset-0 bg-encre/45 backdrop-blur-[2px]" onClick={fermer} aria-label="Fermer le menu" tabIndex={-1} />
          <div className="animate-apparition absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-creme shadow-2xl">
            <div className="flex items-center justify-between border-b border-sable px-5 py-4">
              <span className="flex items-center gap-2.5">
                <LogoMarque className="h-9 w-auto" />
                <span className="font-display text-xl font-semibold">Cœur de Paris</span>
              </span>
              <button
                ref={boutonFermer}
                type="button"
                onClick={fermer}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sable bg-papier"
              >
                <X className="h-5 w-5" aria-hidden />
                <span className="sr-only">Fermer le menu</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 px-5 pt-5">
              <Link
                href={PORTES.chercher.href}
                onClick={fermer}
                className="flex items-center gap-2 rounded-2xl bg-or px-4 py-3 text-sm font-bold text-encre"
              >
                <PORTES.chercher.icone className="h-4 w-4 flex-shrink-0" aria-hidden />
                {PORTES.chercher.titre}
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
                        <span className="block font-semibold text-encre">{s.long}</span>
                        <span className="block text-sm leading-snug text-encre-douce">{s.description}</span>
                      </span>
                      <ArrowRight className="ml-auto mt-3 h-4 w-4 flex-shrink-0 text-encre-pale" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto border-t border-sable bg-encre px-5 py-5 text-white">
              <p className="text-sm font-semibold text-or-clair">Une urgence ?</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { n: "115", t: "Samu social" },
                  { n: "15", t: "SAMU" },
                  { n: "112", t: "Urgences" },
                ].map((u) => (
                  <a key={u.n} href={`tel:${u.n}`} className="rounded-xl bg-white/10 px-2 py-2 text-center hover:bg-white/15">
                    <span className="flex items-center justify-center gap-1 text-lg font-bold">
                      <Phone className="h-3.5 w-3.5" aria-hidden />
                      {u.n}
                    </span>
                    <span className="block text-[11px] text-white/70">{u.t}</span>
                  </a>
                ))}
              </div>
              <div className="mt-4 flex gap-4 text-xs text-white/60">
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
      className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${actif ? "text-coeur" : "text-encre-douce"}`}
    >
      <span aria-hidden>{icone}</span>
      {libelle}
    </Link>
  );
}
