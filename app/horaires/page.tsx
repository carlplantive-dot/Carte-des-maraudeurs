import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Map } from "lucide-react";
import ProgrammeSemaine from "@/components/horaires/ProgrammeSemaine";
import EnTete from "@/components/ui/EnTete";
import { getActionsCoeur } from "@/lib/initiatives";
import { BOUTON_CONTOUR } from "@/lib/styles";
import { instantParis } from "@/lib/time";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Horaires des maraudes",
  description: "Qui passe où, et quand : le programme de la semaine des maraudes, repas et accueils du cœur de Paris.",
};

export default async function PageHoraires() {
  const { actions } = await getActionsCoeur();
  const instant = instantParis();
  return (
    <>
      <EnTete
        icone={CalendarClock}
        surtitre="Horaires"
        titre="Qui passe où, et quand ?"
        actions={
          <Link href="/carte" className={BOUTON_CONTOUR}>
            <Map className="h-4 w-4" aria-hidden />
            Voir sur la carte
          </Link>
        }
      >
        <p>
          Le programme de la semaine des maraudes, repas et accueils du cœur de Paris. Les horaires peuvent évoluer :
          en cas de doute, contactez l’association avant de vous déplacer.
        </p>
      </EnTete>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <ProgrammeSemaine actions={actions} jourInitial={instant.jour} mois={instant.mois} />
      </div>
    </>
  );
}
