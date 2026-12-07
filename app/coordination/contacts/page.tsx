import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Footprints } from "lucide-react";
import Contacts from "@/components/echanges/Contacts";
import { contactsDuCanal } from "@/lib/echanges";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contacts des maraudes",
  description: "Les associations qui font des maraudes au cœur de Paris, avec leurs coordonnées.",
};

const COULEUR = "#C9242C";
const FOND = "#FCEBEA";
const PROGRAMME = "/programme";

/** Les contacts des maraudes : plein écran sur téléphone, une page sur ordinateur. */
export default async function PageContactsCoordination() {
  const contacts = await contactsDuCanal("coordination");
  if (!contacts) notFound();
  const n = contacts.fiches.length;
  const compte = `${n} organisme${n > 1 ? "s" : ""}`;

  return (
    <div className="fixed inset-0 z-[1250] overflow-y-auto overscroll-contain bg-creme lg:static lg:z-auto lg:overflow-visible">
      <header className="sticky top-0 z-10 bg-nuit pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-16 items-center gap-2 pl-1 pr-4">
          <Link href="/coordination" aria-label="Retour à la coordination" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-white/10">
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden />
          </Link>
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <h1 className="text-lg font-bold leading-[1.2]">Contacts des maraudes</h1>
            <span className="truncate text-[13.5px] text-nuit-doux">{compte}</span>
          </span>
          <Link href={PROGRAMME} className="inline-flex h-[38px] flex-shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3 text-sm font-bold hover:bg-white/10">
            <CalendarDays className="h-4 w-4" aria-hidden />
            Programme
          </Link>
        </div>
      </header>

      <div className="mx-auto hidden w-full max-w-5xl items-center gap-4 px-6 pb-2 pt-8 lg:flex">
        <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl" style={{ background: FOND, color: COULEUR }}>
          <Footprints className="h-7 w-7" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <Link href="/coordination" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-encre-douce hover:text-coeur">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            La coordination
          </Link>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre">
            Contacts des maraudes <span className="text-xl font-bold text-encre-douce">{compte}</span>
          </h1>
        </div>
        <Link href={PROGRAMME} className="inline-flex h-11 items-center gap-2 rounded-full border border-sable-fonce bg-papier px-5 text-[15px] font-bold text-encre hover:border-or hover:bg-or-pale">
          <CalendarDays className="h-4 w-4" aria-hidden />
          Programme des maraudes
        </Link>
      </div>

      <div className="mx-auto w-full max-w-5xl pb-[env(safe-area-inset-bottom)] lg:px-2 lg:pb-12">
        <Contacts fiches={contacts.fiches} couleur={COULEUR} fond={FOND} intro={contacts.intro} />
      </div>
    </div>
  );
}
