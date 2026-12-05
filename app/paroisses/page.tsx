import type { Metadata } from "next";
import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { Bougie } from "@/components/Icone";
import ListeParoisses from "@/components/paroisses/ListeParoisses";
import { SOURCE_PAROISSES } from "@/data/paroisses";
import { getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { plageHoraire, resumeJours } from "@/lib/time";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Les paroisses du cœur de Paris",
  description:
    "Les accueils, repas et maraudes des paroisses du Châtelet, des Halles, du Marais et des îles, et un canal de dialogue ouvert aux associations et aux habitants.",
};

export default async function PageParoisses() {
  const { actions } = await getActionsCoeur();
  const liste = paroissesAvecActions(actions);
  const nbActions = liste.reduce((n, p) => n + p.actionsLiees.length, 0);

  return (
    <div className="mx-auto w-full max-w-3xl pb-10 sm:px-6 sm:pb-14">
      <section className="px-4 pt-6 sm:px-0 sm:pt-10">
        <h1 className="max-lg:sr-only font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] text-encre sm:text-[40px]">Les paroisses</h1>
        <p className="mt-1.5 text-[17px] text-encre-douce">
          {liste.length} paroisses · {nbActions} accueils, repas et maraudes
        </p>
      </section>

      <ListeParoisses
        source={SOURCE_PAROISSES}
        paroisses={liste.map((p) => ({
          id: p.id,
          nom: p.nom,
          quartier: p.quartier,
          adresse: p.adresse,
          presentation: p.presentation,
          telephone: p.telephone,
          email: p.email,
          site_web: p.site_web,
          actions: p.actionsLiees.map((a) => ({ id: a.id, nom: a.nom, quand: `${resumeJours(a.jours)} · ${plageHoraire(a)}` })),
        }))}
      />

      <section className="grid grid-cols-2 gap-2.5 px-4 pt-[22px] sm:px-0" aria-label="Avec les paroisses">
        <Link
          href="/echanges/paroisses"
          className="flex items-center gap-3 rounded-[20px] bg-paroisse-pale p-3.5 text-paroisse-fonce transition-colors hover:bg-[#e4e0f3]"
        >
          <MessagesSquare className="h-6 w-6 flex-shrink-0 text-paroisse" aria-hidden />
          <span className="text-base font-bold">Dialoguer</span>
        </Link>
        <Link href="/prieres" className="flex items-center gap-3 rounded-[20px] bg-or-clair p-3.5 text-[#5C3E06] transition-colors hover:bg-[#f8dfa6]">
          <Bougie className="h-7 w-auto flex-shrink-0" />
          <span className="text-base font-bold">Prier</span>
        </Link>
      </section>
    </div>
  );
}
