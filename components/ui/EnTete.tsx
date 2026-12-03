import type { LucideIcon } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";

interface Props {
  icone?: LucideIcon;
  surtitre?: string;
  titre: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** Contenu placé à droite sur grand écran (chiffres, image…). */
  aside?: React.ReactNode;
}

/** En-tête de page : surtitre, grand titre, chapeau et actions. */
export default function EnTete({ icone: IconeEnTete, surtitre, titre, children, actions, aside }: Props) {
  return (
    <header className="relative overflow-hidden border-b border-sable bg-gradient-to-b from-or-pale via-creme to-creme">
      <LogoMarque
        className="pointer-events-none absolute -right-16 -top-6 hidden h-80 w-auto opacity-[0.07] md:block"
        monochrome="#94650C"
      />
      <div className="relative mx-auto grid grid-cols-1 max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="animate-apparition">
          {surtitre && (
            <p className="inline-flex items-center gap-2 rounded-full border border-or/40 bg-papier/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-coeur shadow-douce">
              {IconeEnTete && <IconeEnTete className="h-3.5 w-3.5" aria-hidden />}
              {surtitre}
            </p>
          )}
          <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.4rem] font-semibold leading-[1.05] tracking-tight text-encre sm:text-5xl">
            {titre}
          </h1>
          {children && <div className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-encre-douce">{children}</div>}
          {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {aside && <div className="animate-apparition">{aside}</div>}
      </div>
    </header>
  );
}
