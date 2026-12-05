import { Accessibility, Bus, DoorOpen, Languages, TriangleAlert, Users } from "lucide-react";
import Icone from "@/components/Icone";
import { AIDES, aidesAction } from "@/lib/aides";
import { couleursLigne, lireTransports } from "@/lib/transports";
import { EtatOuverture, InstantParis, JOURS, libellePlages } from "@/lib/time";
import { Maraude } from "@/types/maraude";

/**
 * Le détail d'un lieu ou d'une action : état d'ouverture, alerte, besoins,
 * public, horaires jour par jour, accès et transports. Utilisé sur la fiche
 * complète et dans la fiche de la carte, pour qu'elles se ressemblent.
 */

const STYLES_ETAT: Record<EtatOuverture["etat"], { fond: string; point: string }> = {
  ouvert: { fond: "bg-sauge-pale text-sauge-fonce", point: "bg-sauge" },
  bientot: { fond: "bg-or-pale text-or-fonce", point: "bg-or" },
  ferme: { fond: "bg-creme-fonce text-encre-douce", point: "bg-encre-pale" },
  "ferme-temporairement": { fond: "bg-coeur-pale text-coeur-fonce", point: "bg-coeur" },
};

/** « Ouvert maintenant · jusqu'à 18h » */
export function PastilleEtat({ etat, className = "" }: { etat: EtatOuverture; className?: string }) {
  const style = STYLES_ETAT[etat.etat];
  return (
    <span className={`inline-flex items-center gap-[7px] rounded-full px-3 py-1.5 text-[15px] font-bold leading-tight ${style.fond} ${className}`}>
      <span className={`h-2 w-2 flex-shrink-0 rounded-full ${style.point}`} aria-hidden />
      {etat.libelle}
    </span>
  );
}

export function AlerteLieu({ action, className = "" }: { action: Maraude; className?: string }) {
  if (!action.alerte) return null;
  return (
    <p className={`flex items-start gap-2.5 rounded-2xl bg-coeur-pale px-3.5 py-3 text-[15px] font-semibold leading-snug text-coeur-fonce ${className}`}>
      <TriangleAlert className="mt-px h-[18px] w-[18px] flex-shrink-0" aria-hidden />
      {action.alerte}
    </p>
  );
}

/** Les besoins auxquels répond le lieu, en tuiles d'icônes (six par ligne). */
export function TuilesAides({ action, className = "" }: { action: Maraude; className?: string }) {
  const aides = aidesAction(action);
  if (aides.length === 0) return null;
  return (
    <ul className={`grid grid-cols-6 gap-y-3 ${className}`} aria-label="Ce que l’on trouve ici">
      {aides.map((a) => (
        <li key={a} className="flex min-w-0 flex-col items-center gap-1.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-[14px]"
            style={{ background: AIDES[a].bg, color: AIDES[a].color }}
            aria-hidden
          >
            <Icone nom={AIDES[a].icone} className="h-5 w-5" />
          </span>
          <span className="whitespace-nowrap text-[12.5px] font-bold leading-tight tracking-[-0.01em] text-encre-moyenne" aria-hidden>
            {AIDES[a].court}
          </span>
          <span className="sr-only">{AIDES[a].libelle}</span>
        </li>
      ))}
    </ul>
  );
}

/** « Pour qui : … », en encart violet sous l'en-tête. */
export function PourQui({ action, className = "" }: { action: Maraude; className?: string }) {
  if (!action.public) return null;
  return (
    <div className={`flex gap-3 rounded-[18px] bg-paroisse-pale px-4 py-3.5 text-paroisse-fonce ${className}`}>
      <Users className="mt-px h-[22px] w-[22px] flex-shrink-0 text-paroisse" aria-hidden />
      <p className="text-[15.5px] leading-[1.45]">
        <strong className="font-bold">Pour qui :</strong> {action.public}
      </p>
    </div>
  );
}

function Rangee({ icone: IconeRangee, children }: { icone: typeof Users; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <IconeRangee className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-or-fonce" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-[15px] leading-normal text-encre-moyenne">{children}</div>
    </div>
  );
}

function PastilleLigne({ ligne }: { ligne: string }) {
  const [fond, texte] = couleursLigne(ligne);
  return (
    <span
      className="inline-flex h-7 min-w-[30px] items-center justify-center rounded-full px-2 text-[13px] font-bold"
      style={{ background: fond, color: texte }}
    >
      <span aria-hidden>M {ligne}</span>
      <span className="sr-only">ligne {ligne}</span>
    </span>
  );
}

/** « Venir : métro Hôtel de Ville » et les pastilles des lignes et des bus. */
function Venir({ texte }: { texte: string }) {
  const t = lireTransports(texte);
  if (!t || (t.stations.length === 0 && t.bus.length === 0)) {
    return (
      <p>
        <strong className="font-bold text-encre">Venir :</strong> {texte}
      </p>
    );
  }
  // Plusieurs stations qui ont chacune leurs lignes : chaque station garde ses pastilles.
  const parStation = t.stations.filter((s) => s.lignes.length).length > 1;
  const lignes = t.stations.flatMap((s) => s.lignes);
  const debut = [t.stations.length ? `${t.mode ?? "métro"}${parStation ? "" : ` ${t.stations.map((s) => s.nom).join(", ")}`}` : "", ...t.autres]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <p className="text-encre">
        <strong className="font-bold">Venir :</strong> {debut}
      </p>
      <p className="flex flex-wrap items-center gap-1.5">
        {parStation
          ? t.stations.map((s) => (
              <span key={s.nom} className="inline-flex items-center gap-1.5 pr-1.5 font-semibold text-encre">
                {s.nom}
                {s.lignes.map((l) => (
                  <PastilleLigne key={l} ligne={l} />
                ))}
              </span>
            ))
          : lignes.map((l) => <PastilleLigne key={l} ligne={l} />)}
        {t.bus.length > 0 && (
          <span className="inline-flex min-h-7 items-center rounded-lg bg-sable px-2.5 py-1 text-[13px] font-bold leading-tight text-encre">
            Bus {t.bus.join(" · ")}
          </span>
        )}
      </p>
    </>
  );
}

/** Accès, transports, langues, accessibilité (le public est dans « Pour qui »). */
export function InfosPratiques({ action, className = "" }: { action: Maraude; className?: string }) {
  if (!action.acces && !action.transports && !action.langues?.length && !action.pmr) return null;
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {action.acces && (
        <Rangee icone={DoorOpen}>
          <p>
            <strong className="font-bold text-encre">Accès :</strong> {action.acces}
          </p>
        </Rangee>
      )}
      {action.transports && (
        <Rangee icone={Bus}>
          <Venir texte={action.transports} />
        </Rangee>
      )}
      {action.langues?.length ? (
        <Rangee icone={Languages}>
          <p className="font-bold text-encre">Langues parlées</p>
          <ul className="flex flex-wrap gap-1.5">
            {action.langues.map((l) => (
              <li key={l} className="rounded-full border border-or-clair bg-or-pale px-2.5 py-1 text-[13.5px] font-semibold leading-tight text-encre">
                {l}
              </li>
            ))}
          </ul>
        </Rangee>
      ) : null}
      {action.pmr && (
        <Rangee icone={Accessibility}>
          <p>
            <strong className="font-bold text-encre">Accessible</strong> aux personnes à mobilité réduite
          </p>
        </Rangee>
      )}
    </div>
  );
}

/** Les horaires d'ouverture jour par jour, le jour même mis en avant. */
export function HorairesSemaine({ action, instant, className = "" }: { action: Maraude; instant: InstantParis; className?: string }) {
  if (!action.plages) return null;
  return (
    <div className={`rounded-[20px] border border-sable bg-papier p-2 ${className}`}>
      <table className="w-full border-separate border-spacing-0 text-[15.5px]">
        <caption className={action.horaire ? "px-2 pb-2.5 pt-1.5 text-left text-[14.5px] leading-snug text-encre-douce" : "sr-only"}>
          {action.horaire || "Horaires d’ouverture"}
        </caption>
        <tbody>
          {JOURS.map((j) => {
            const plages = libellePlages(action, j);
            const aujourdhui = j === instant.jour;
            const fond = aujourdhui ? "bg-or-pale" : "";
            const graisseJour = aujourdhui ? "font-bold" : "font-semibold";
            const graisseHeures = plages ? graisseJour : "font-normal";
            return (
              <tr key={j} className={plages ? "text-encre" : "text-encre-douce"}>
                <th scope="row" className={`rounded-l-xl px-2.5 py-[9px] text-left ${fond} ${graisseJour}`}>
                  {j}
                  {aujourdhui && <span className="ml-1.5 rounded-full bg-or px-2 py-0.5 align-[1px] text-[11.5px] font-bold text-encre">aujourd’hui</span>}
                </th>
                <td className={`rounded-r-xl px-2.5 py-[9px] text-right ${fond} ${graisseHeures}`}>{plages ?? "Fermé"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Les jours de passage d'une maraude, en pastilles. */
export function JoursSemaine({ action, instant, className = "" }: { action: Maraude; instant: InstantParis; className?: string }) {
  return (
    <ul className={`grid grid-cols-7 gap-1.5 ${className}`} aria-label="Jours de la semaine">
      {JOURS.map((j) => {
        const actif = action.jours.includes(j);
        return (
          <li
            key={j}
            className={`rounded-xl py-2 text-center text-xs font-bold ${actif ? "bg-nuit text-white" : "bg-creme-fonce text-encre-pale"} ${
              instant.jour === j ? "ring-2 ring-or ring-offset-2 ring-offset-papier" : ""
            }`}
            aria-label={`${j} : ${actif ? "oui" : "non"}${instant.jour === j ? " (aujourd’hui)" : ""}`}
          >
            {j.slice(0, 3)}
          </li>
        );
      })}
    </ul>
  );
}
