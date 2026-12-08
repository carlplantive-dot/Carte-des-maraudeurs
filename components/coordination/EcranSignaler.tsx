import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Le cadre des écrans « Signaler une situation inquiétante » : plein écran
 * sur téléphone (en-tête bleu nuit, retour), une page sur ordinateur.
 */
export default function EcranSignaler({
  titre,
  sousTitre,
  retour,
  libelleRetour,
  children,
}: {
  titre: string;
  sousTitre: string;
  retour: string;
  libelleRetour: string;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[1250] overflow-y-auto overscroll-contain bg-[#FBFAF7] lg:static lg:z-auto lg:overflow-visible">
      <header className="sticky top-0 z-20 bg-nuit pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-16 items-center gap-2 pl-1 pr-4">
          <Link href={retour} aria-label={libelleRetour} className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-white/10">
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden />
          </Link>
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <h1 className="truncate text-lg font-bold leading-[1.2]">{titre}</h1>
            <span className="truncate text-[13.5px] text-nuit-doux">{sousTitre}</span>
          </span>
        </div>
      </header>
      <div className="mx-auto hidden w-full max-w-2xl px-6 pb-2 pt-8 lg:block">
        <Link href={retour} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-encre-douce hover:text-coeur">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {libelleRetour}
        </Link>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-nuit">{titre}</h1>
        <p className="mt-1 text-[16px] text-encre-douce">{sousTitre}</p>
      </div>
      {children}
    </div>
  );
}
