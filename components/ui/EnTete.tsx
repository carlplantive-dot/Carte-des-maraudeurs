import type { LucideIcon } from "lucide-react";

interface Props {
  icone?: LucideIcon;
  surtitre?: string;
  titre: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** Contenu placé à droite sur grand écran (chiffres, image…). */
  aside?: React.ReactNode;
}

/** En-tête de page : surtitre, grand titre (Plus Jakarta Sans), chapeau et actions, sur le crème. */
export default function EnTete({ icone: IconeEnTete, surtitre, titre, children, actions, aside }: Props) {
  return (
    <header className="bg-creme">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pb-3 pt-4 sm:px-6 sm:pb-8 sm:pt-10 lg:pb-4 lg:pt-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="animate-apparition">
          {surtitre && (
            <p className="mb-1.5 hidden items-center lg:inline-flex gap-2 text-[13px] font-bold uppercase tracking-[0.14em] text-coeur">
              {IconeEnTete && <IconeEnTete className="h-4 w-4" aria-hidden />}
              {surtitre}
            </p>
          )}
          <h1 className="max-w-3xl text-balance font-display text-[25px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre sm:text-[44px] lg:text-[34px]">
            {titre}
          </h1>
          {children && <div className="mt-1.5 max-w-2xl text-pretty text-[15px] leading-snug text-encre-douce sm:mt-2 sm:text-[17px] sm:leading-relaxed lg:text-base">{children}</div>}
          {actions && <div className="mt-5 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {aside && <div className="animate-apparition">{aside}</div>}
      </div>
    </header>
  );
}
