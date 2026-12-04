import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NOEL, compteARebours, dateNoelEnLettres, joursAvantNoel, prochainNoel, titreNoelInsecable } from "@/data/noel";
import { capitale } from "@/lib/format";
import { InstantParis } from "@/lib/time";

/** « de 11h30 à 19h » → « 11h30 – 19h » */
function plage(horaires: string): string {
  return horaires.replace(/^de (.+) à (.+)$/, "$1 – $2");
}

/** Le rendez-vous de l'hiver, en carte bleu nuit. */
export default function BanniereNoel({ instant }: { instant: InstantParis }) {
  const jours = joursAvantNoel(instant.annee, instant.mois, instant.quantieme);
  const { date } = prochainNoel(instant.annee, instant.mois, instant.quantieme);
  const [debutTitre, finTitre] = titreNoelInsecable();
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-nuit p-[18px] text-white shadow-[0_16px_32px_-18px_rgb(21_32_59/0.7)] sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-6 sm:p-7">
      <div className="flex items-center gap-3.5 sm:contents">
        <Image
          src="/brand/noel-des-sans-abris.webp"
          alt="Logo du Noël des sans-abris"
          width={400}
          height={400}
          sizes="(min-width: 640px) 112px, 64px"
          className="h-16 w-16 flex-shrink-0 rounded-full bg-white sm:h-28 sm:w-28"
        />
        <div className="flex flex-col gap-[3px] sm:gap-1.5">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-or-vif sm:text-[13px]">
            Chaque hiver · {compteARebours(jours)}
          </p>
          <h3 className="font-display text-[21px] font-bold leading-[1.1] tracking-[-0.01em] sm:text-3xl">
            {debutTitre} <span className="whitespace-nowrap">{finTitre}</span>
          </h3>
          <p className="text-[15px] sm:text-lg">
            <strong className="font-bold">{capitale(dateNoelEnLettres(date))}</strong>, {plage(NOEL.horaires)}
          </p>
          <p className="hidden text-[15px] leading-[1.45] text-nuit-pale sm:block">
            Repas de fête, vestiaire chaud, soins, cadeaux et chants.
          </p>
        </div>
      </div>
      <p className="text-[15px] leading-[1.45] text-nuit-pale sm:hidden">Repas de fête, vestiaire chaud, soins, cadeaux et chants.</p>
      <Link
        href="/noel"
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-or px-7 text-base font-bold text-nuit transition-colors hover:bg-or-vif"
      >
        Je participe
        <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
      </Link>
    </section>
  );
}
