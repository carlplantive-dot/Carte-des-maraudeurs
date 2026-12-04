import { Accessibility, Bus, DoorOpen, Languages, TriangleAlert, Users } from "lucide-react";
import Icone from "@/components/Icone";
import { AIDES, aidesAction } from "@/lib/aides";
import { InstantParis, JOURS, libellePlages } from "@/lib/time";
import { Maraude } from "@/types/maraude";

/**
 * Le détail d'un lieu d'accueil (fiches Soliguide) : alerte, public, accès,
 * horaires jour par jour, services proposés. Utilisé dans la fiche de la carte
 * et sur la page de l'action.
 */

export function AlerteLieu({ action, className = "" }: { action: Maraude; className?: string }) {
  if (!action.alerte) return null;
  return (
    <p className={`flex items-start gap-2 rounded-2xl bg-coeur-pale px-3.5 py-2.5 text-sm font-semibold leading-snug text-coeur-fonce ${className}`}>
      <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
      {action.alerte}
    </p>
  );
}

export function PastillesAides({ action, className = "" }: { action: Maraude; className?: string }) {
  const aides = aidesAction(action);
  if (aides.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Ce que l’on trouve ici">
      {aides.map((a) => (
        <li
          key={a}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
          style={{ background: AIDES[a].bg, color: AIDES[a].color }}
        >
          <Icone nom={AIDES[a].icone} className="h-3.5 w-3.5" />
          {AIDES[a].libelle}
        </li>
      ))}
    </ul>
  );
}

function Info({ icone: IconeInfo, titre, children }: { icone: typeof Users; titre: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 text-[15px] leading-snug">
      <IconeInfo className="mt-0.5 h-4 w-4 flex-shrink-0 text-or-fonce" aria-hidden />
      <p className="min-w-0 text-encre">
        <span className="font-semibold">{titre} : </span>
        <span className="text-encre-douce">{children}</span>
      </p>
    </div>
  );
}

/** Public, accès, transports, langues, accessibilité. */
export function InfosPratiques({ action }: { action: Maraude }) {
  if (!action.public && !action.acces && !action.transports && !action.langues?.length && !action.pmr) return null;
  return (
    <div className="flex flex-col gap-2">
      {action.public && <Info icone={Users} titre="Pour qui">{action.public}</Info>}
      {action.acces && <Info icone={DoorOpen} titre="Accès">{action.acces}</Info>}
      {action.transports && <Info icone={Bus} titre="Venir">{action.transports}</Info>}
      {action.langues?.length ? <Info icone={Languages} titre="Langues">{action.langues.join(", ")}</Info> : null}
      {action.pmr && <Info icone={Accessibility} titre="Accessibilité">accessible aux personnes à mobilité réduite</Info>}
    </div>
  );
}

/** Les horaires d'ouverture jour par jour, le jour même mis en avant. */
export function HorairesSemaine({ action, instant }: { action: Maraude; instant: InstantParis }) {
  if (!action.plages) return null;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Horaires d’ouverture</caption>
      <tbody>
        {JOURS.map((j) => {
          const plages = libellePlages(action, j);
          const aujourdhui = j === instant.jour;
          return (
            <tr key={j} className={aujourdhui ? "bg-or-pale font-semibold text-encre" : "text-encre-douce"}>
              <th scope="row" className="rounded-l-lg py-1 pl-2 pr-3 text-left font-semibold">
                {j}
                {aujourdhui && <span className="sr-only"> (aujourd’hui)</span>}
              </th>
              <td className="rounded-r-lg py-1 pr-2 text-right">{plages ?? <span className="text-encre-pale">Fermé</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** La liste des services proposés sur place. */
export function ServicesLieu({ action, compact = false }: { action: Maraude; compact?: boolean }) {
  if (!action.services?.length) return null;
  return (
    <ul className="flex flex-col gap-2">
      {action.services.map((s) => {
        const info = s.aide ? AIDES[s.aide] : undefined;
        return (
          <li key={s.nom} className={`flex items-start gap-2.5 rounded-2xl bg-creme ${compact ? "px-3 py-2" : "px-4 py-3"}`}>
            {info && (
              <span
                className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
                style={{ background: info.bg, color: info.color }}
                title={info.libelle}
              >
                <Icone nom={info.icone} className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0 flex-1 text-sm leading-snug">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-encre">
                {s.nom}
                {s.alerte && (
                  <span className="rounded-full bg-coeur-pale px-2 py-0.5 text-[11px] font-bold text-coeur-fonce">{s.alerte}</span>
                )}
              </p>
              {s.detail && <p className="mt-0.5 text-encre-douce">{s.detail}</p>}
              {s.horaires && <p className="mt-0.5 font-semibold text-encre-douce">{s.horaires}</p>}
              {s.modalite && <p className="mt-0.5 text-xs text-encre-pale">{s.modalite}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
