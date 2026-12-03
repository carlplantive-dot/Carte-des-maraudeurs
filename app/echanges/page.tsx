import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Church, Megaphone, MessagesSquare, ShieldCheck } from "lucide-react";
import Canal from "@/components/communaute/Canal";
import AvisDemo from "@/components/ui/AvisDemo";
import EnTete from "@/components/ui/EnTete";
import { CANAUX, CANAUX_ECHANGES } from "@/data/canaux";
import { listerMessages } from "@/lib/communaute";
import { store } from "@/lib/store";
import { CanalId } from "@/types/communaute";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Le canal des acteurs",
  description:
    "Associations, maraudeurs, bénévoles, commerçants et habitants du cœur de Paris se parlent, coordonnent leurs tournées et préparent le Noël des sans-abris.",
};

export default async function PageEchanges({ searchParams }: { searchParams: Promise<{ canal?: string }> }) {
  const { canal: demande } = await searchParams;
  const canal: CanalId = CANAUX_ECHANGES.includes(demande as CanalId) ? (demande as CanalId) : "acteurs";
  const initial = await listerMessages(canal);
  const infos = CANAUX[canal];

  return (
    <>
      <EnTete icone={MessagesSquare} surtitre="Échanges" titre="Le canal des acteurs de la solidarité">
        <p>
          Associations, maraudeurs, bénévoles, commerçants, habitants : on se présente, on coordonne les tournées, on
          s’entraide. Ici, on se parle pour mieux veiller sur le quartier.
        </p>
      </EnTete>
      <div className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[18rem_1fr]">
        <aside className="flex min-w-0 flex-col gap-4">
          <nav aria-label="Canaux" className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {CANAUX_ECHANGES.map((id) => {
              const actif = id === canal;
              return (
                <Link
                  key={id}
                  href={`/echanges?canal=${id}`}
                  aria-current={actif ? "page" : undefined}
                  className={`flex-shrink-0 rounded-2xl border px-4 py-3 transition-colors lg:flex-shrink ${
                    actif ? "border-encre bg-encre text-white" : "border-sable bg-papier hover:border-or"
                  }`}
                >
                  <span className="block font-semibold"># {CANAUX[id].nom}</span>
                  <span className={`mt-0.5 hidden text-sm leading-snug lg:block ${actif ? "text-white/75" : "text-encre-douce"}`}>
                    {CANAUX[id].description}
                  </span>
                </Link>
              );
            })}
            <Link
              href="/paroisses#dialogue"
              className="flex flex-shrink-0 items-center gap-2 rounded-2xl border border-sable bg-papier px-4 py-3 hover:border-or lg:flex-shrink"
            >
              <Church className="h-4 w-4 text-[#4E4592]" aria-hidden />
              <span className="font-semibold"># Dialogue avec les paroisses</span>
            </Link>
          </nav>

          <div className="hidden rounded-3xl border border-sable bg-creme-fonce p-5 text-sm leading-relaxed text-encre-douce lg:block">
            <p className="flex items-center gap-2 font-bold text-encre">
              <ShieldCheck className="h-4 w-4 text-sauge" aria-hidden />
              Un lieu sûr
            </p>
            <p className="mt-2">
              Pas de nom, de photo ni d’information de santé sur une personne accompagnée. Un message déplacé ? Signalez-le :
              il est masqué après plusieurs signalements.
            </p>
            <Link href="/charte" className="mt-2 inline-flex items-center gap-1 font-semibold text-coeur hover:underline">
              Lire la charte
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <Link
            href="/signaler"
            className="hidden items-start gap-3 rounded-3xl bg-coeur p-5 text-white shadow-chaude hover:bg-coeur-fonce lg:flex"
          >
            <Megaphone className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden />
            <span className="text-sm leading-relaxed">
              <strong className="block text-base">Quelqu’un a besoin d’aide ?</strong>
              Utilisez plutôt le signalement : il reste visible jusqu’à ce que quelqu’un s’en charge.
            </span>
          </Link>
        </aside>

        <section aria-labelledby="titre-canal" className="flex min-w-0 flex-col gap-4">
          <div>
            <h2 id="titre-canal" className="font-display text-2xl font-semibold">
              # {infos.nom}
            </h2>
            <p className="mt-1 text-encre-douce">{infos.description}</p>
          </div>
          <AvisDemo persistant={store.infos().persistant} />
          <Canal key={canal} canal={canal} initial={initial} />
        </section>
      </div>
    </>
  );
}
