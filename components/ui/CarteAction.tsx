import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import Icone from "@/components/Icone";
import { BadgeBientot, BadgeEnCours, BadgeSaison } from "@/components/ui/Badges";
import { CATEGORIES, getCategorie } from "@/lib/categories";
import { adresseCourte, capitale } from "@/lib/format";
import { libellePeriode, libellePlages, plageHoraire, resumeJours } from "@/lib/time";
import { Jour, Maraude } from "@/types/maraude";

export type StatutAction = "en-cours" | "bientot" | null | undefined;

/** Les lieux d'accueil clés ont leur propre pastille : une porte ouverte. */
const LIEU_CLE = { icone: "door-open" as const, color: "#2F6F66", bg: "#E6F2EF", label: "Lieu d’accueil clé" };

export function PastilleCategorie({ action, className = "h-11 w-11" }: { action: Maraude; className?: string }) {
  const cat = action.lieu_cle ? LIEU_CLE : CATEGORIES[getCategorie(action)];
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center rounded-xl ${className}`}
      style={{ background: cat.bg, color: cat.color }}
      title={cat.label}
    >
      <Icone nom={cat.icone} className="h-5 w-5" />
    </span>
  );
}

interface Props {
  action: Maraude;
  statut?: StatutAction;
  /** Afficher les jours (inutile dans une vue déjà organisée par jour). */
  avecJours?: boolean;
  /** Le jour affiché : pour un lieu aux horaires jour par jour, ceux de ce jour. */
  jour?: Jour;
}

/** Une action solidaire en carte cliquable. */
export default function CarteAction({ action, statut, avecJours = true, jour }: Props) {
  const periode = libellePeriode(action);
  return (
    <Link
      href={`/action/${action.id}`}
      className="group flex gap-3.5 rounded-2xl border border-sable bg-papier p-4 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
    >
      <PastilleCategorie action={action} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold leading-snug text-encre group-hover:text-coeur">{action.nom}</span>
          {statut === "en-cours" && <BadgeEnCours />}
          {statut === "bientot" && <BadgeBientot />}
        </span>
        <span className="mt-0.5 block truncate text-sm text-encre-douce">{action.association}</span>
        <span className="mt-2 flex flex-col gap-1 text-sm text-encre-douce sm:flex-row sm:flex-wrap sm:gap-x-4">
          <span className="inline-flex items-start gap-1.5">
            <Clock className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
            <span>
              {avecJours && <>{resumeJours(action.jours)} · </>}
              {(jour && libellePlages(action, jour)) || plageHoraire(action)}
            </span>
          </span>
          <span className="inline-flex items-start gap-1.5">
            <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
            <span>{adresseCourte(action.adresse)}</span>
          </span>
        </span>
        {periode && (
          <span className="mt-2 flex">
            <BadgeSaison libelle={capitale(periode)} />
          </span>
        )}
      </span>
    </Link>
  );
}
