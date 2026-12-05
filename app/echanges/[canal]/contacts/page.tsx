import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Map as IconeCarte } from "lucide-react";
import Contacts from "@/components/echanges/Contacts";
import IconeCanal, { APPARENCE_CANAL } from "@/components/echanges/IconeCanal";
import { CANAUX, CANAUX_ECHANGES } from "@/data/canaux";
import { CARTE_DU_CANAL, contactsDuCanal, UNITE_CONTACTS } from "@/lib/echanges";
import { CanalId } from "@/types/communaute";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ canal: string }> };

function lireCanal(canal: string): CanalId | null {
  return CANAUX_ECHANGES.includes(canal as CanalId) ? (canal as CanalId) : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const canal = lireCanal((await params).canal);
  if (!canal) return { title: "Canal introuvable" };
  return { title: `Contacts · ${CANAUX[canal].nom}`, description: `Les contacts utiles du canal ${CANAUX[canal].nom}.` };
}

/** Les contacts d'un canal : plein écran sur téléphone, une page sur ordinateur. */
export default async function PageContactsCanal({ params }: Params) {
  const canal = lireCanal((await params).canal);
  if (!canal) notFound();
  const contacts = await contactsDuCanal(canal);
  if (!contacts) notFound();
  const infos = CANAUX[canal];
  const apparence = APPARENCE_CANAL[canal];
  const [un, plusieurs] = UNITE_CONTACTS[canal] ?? ["contact", "contacts"];
  const n = contacts.fiches.length;
  const compte = `${n} ${n > 1 ? plusieurs : un}`;
  const carte = CARTE_DU_CANAL[canal];

  return (
    <div className="fixed inset-0 z-[1250] overflow-y-auto overscroll-contain bg-creme lg:static lg:z-auto lg:overflow-visible">
      <header className="sticky top-0 z-10 bg-nuit pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-16 items-center gap-2 pl-1 pr-4">
          <Link
            href={`/echanges/${canal}`}
            aria-label="Retour à la conversation"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-white/10"
          >
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden />
          </Link>
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <h1 className="text-lg font-bold leading-[1.2]">Contacts</h1>
            <span className="truncate text-[13.5px] text-nuit-doux">
              {infos.nom} · {compte}
            </span>
          </span>
          {carte && (
            <Link
              href={carte}
              className="inline-flex h-[38px] flex-shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3 text-sm font-bold hover:bg-white/10"
            >
              <IconeCarte className="h-4 w-4" aria-hidden />
              Carte
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto hidden w-full max-w-5xl items-center gap-4 px-6 pb-2 pt-8 lg:flex">
        <IconeCanal canal={canal} taille="lg" />
        <div className="min-w-0 flex-1">
          <Link href={`/echanges/${canal}`} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-encre-douce hover:text-coeur">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            La conversation {infos.nom}
          </Link>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre">
            Contacts <span className="text-xl font-bold text-encre-douce">{compte}</span>
          </h1>
        </div>
        {carte && (
          <Link
            href={carte}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-sable-fonce bg-papier px-5 text-[15px] font-bold text-encre hover:border-or hover:bg-or-pale"
          >
            <IconeCarte className="h-4 w-4" aria-hidden />
            Sur la carte
          </Link>
        )}
      </div>

      <div className="mx-auto w-full max-w-5xl pb-[env(safe-area-inset-bottom)] lg:px-2 lg:pb-12">
        <Contacts fiches={contacts.fiches} couleur={apparence.couleur} fond={apparence.fond} intro={contacts.intro} />
      </div>
    </div>
  );
}
