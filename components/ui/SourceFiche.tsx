import { BadgeCheck, CircleAlert } from "lucide-react";
import { VERIFICATION_ANCIENNE_MOIS } from "@/data/corrections";
import { dateDuJour } from "@/lib/format";
import { Maraude } from "@/types/maraude";

/** Une vérification plus vieille que quelques mois ne garantit plus grand-chose. */
function estAncienne(aaaammjj: string): boolean {
  const limite = new Date();
  limite.setMonth(limite.getMonth() - VERIFICATION_ANCIENNE_MOIS);
  return Date.parse(`${aaaammjj}T12:00:00Z`) < limite.getTime();
}

interface SourceInfoProps {
  /** D'où vient l'information. */
  source?: string;
  /** La page de la source, quand elle existe. */
  url?: string;
  /** Date de vérification (AAAA-MM-JJ). */
  verifieLe?: string;
  /** Jusqu'à quand, ou à quelle date, l'information de la source vaut. */
  validite?: string;
  /** Mise en garde ajoutée sous la source (fiche non vérifiée, d'illustration…). */
  mise_en_garde?: string;
  className?: string;
}

/**
 * Le pied de chaque fiche : d'où vient l'information, et quand elle a été vérifiée.
 * Toujours affiché, même quand la source n'est pas connue : on le dit plutôt que de le taire.
 */
export function SourceInfo({ source, url, verifieLe, validite, mise_en_garde, className = "" }: SourceInfoProps) {
  const ancienne = verifieLe ? estAncienne(verifieLe) : false;
  return (
    <footer className={`flex flex-col gap-1.5 border-t border-sable pt-3.5 text-[13px] leading-relaxed text-encre-douce ${className}`}>
      <p>
        <span className="font-bold uppercase tracking-[0.12em]">Source</span>
        {" · "}
        {source ? (
          url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-coeur">
              {source}
            </a>
          ) : (
            <span className="font-semibold text-encre-douce">{source}</span>
          )
        ) : (
          <span className="font-semibold text-encre-douce">non renseignée</span>
        )}
      </p>
      {validite && (
        <p>
          <span className="font-bold uppercase tracking-[0.12em]">Validité</span>
          {" · "}
          <span className="font-semibold text-encre-douce">{validite}</span>
        </p>
      )}
      {verifieLe && !ancienne && (
        <p className="flex items-center gap-1.5 font-bold text-sauge-fonce">
          <BadgeCheck className="h-[15px] w-[15px] flex-shrink-0" aria-hidden />
          Vérifiée le {dateDuJour(verifieLe)}
        </p>
      )}
      {(!verifieLe || ancienne || mise_en_garde) && (
        <p className="flex items-start gap-1.5 rounded-xl bg-or-pale px-3 py-2 text-or-fonce">
          <CircleAlert className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          <span>
            {mise_en_garde ??
              (verifieLe
                ? `Vérifiée le ${dateDuJour(verifieLe)}, il y a plus de ${VERIFICATION_ANCIENNE_MOIS} mois. Si vous pouvez, appelez avant de vous déplacer.`
                : "Fiche pas encore vérifiée. Si vous pouvez, appelez avant de vous déplacer.")}
          </span>
        </p>
      )}
    </footer>
  );
}

/** Le pied d'une fiche d'action (maraude, lieu d'accueil). */
export default function SourceFiche({ action, className = "" }: { action: Maraude; className?: string }) {
  return (
    <SourceInfo
      source={action.source}
      url={action.source_url}
      verifieLe={action.verifie_le}
      validite={action.validite}
      className={className}
    />
  );
}
