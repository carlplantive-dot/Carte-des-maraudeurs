import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SignalementSamu from "@/components/coordination/SignalementSamu";

export const metadata: Metadata = {
  title: "Signaler une situation inquiétante",
  description: "Quand appeler le 112 ou le 115, quand faire un signalement écrit à la veille sociale, et un e-mail de signalement complet à préparer.",
};

/** Signaler une personne à la rue au Samu social : plein écran sur téléphone, une page sur ordinateur. */
export default function PageSamuSocial() {
  return (
    <div className="fixed inset-0 z-[1250] overflow-y-auto overscroll-contain bg-creme lg:static lg:z-auto lg:overflow-visible">
      <header className="sticky top-0 z-10 bg-nuit pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-16 items-center gap-2 pl-1 pr-4">
          <Link href="/coordination" aria-label="Retour à la coordination" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-white/10">
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden />
          </Link>
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <h1 className="text-lg font-bold leading-[1.2]">Signaler une situation inquiétante</h1>
            <span className="truncate text-[13.5px] text-nuit-doux">Appeler, ou écrire à la veille sociale</span>
          </span>
        </div>
      </header>
      <div className="mx-auto hidden w-full max-w-2xl px-6 pb-2 pt-8 lg:block">
        <Link href="/coordination" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-encre-douce hover:text-coeur">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          La coordination
        </Link>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre">Signaler une situation inquiétante</h1>
      </div>
      <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(32px+env(safe-area-inset-bottom))] pt-4 lg:px-6 lg:pb-12">
        <SignalementSamu />
        <p className="mt-6 text-[12.5px] leading-snug text-encre-pale">
          D’après la présentation du Samusocial de Paris aux maraudes bénévoles (janvier 2025) : contenu d’un signalement, rôle du 115 et de la
          Coordination des Acteurs de la Veille Sociale.
        </p>
      </div>
    </div>
  );
}
