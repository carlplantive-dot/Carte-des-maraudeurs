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

/** D'où vient l'information d'une fiche, et quand elle a été vérifiée. */
export default function SourceFiche({ action, className = "" }: { action: Maraude; className?: string }) {
  const source = action.source && (
    <>
      Source :{" "}
      {action.source_url ? (
        <a href={action.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-2 hover:text-encre hover:underline">
          {action.source}
        </a>
      ) : (
        <span className="font-semibold">{action.source}</span>
      )}
    </>
  );

  if (!action.verifie_le || estAncienne(action.verifie_le)) {
    return (
      <p className={`flex items-start gap-1.5 rounded-xl bg-or-pale px-3 py-2 text-xs leading-relaxed text-or-fonce ${className}`}>
        <CircleAlert className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        <span>
          {action.verifie_le ? (
            <>Vérifiée le {dateDuJour(action.verifie_le)}, il y a plus de {VERIFICATION_ANCIENNE_MOIS} mois.</>
          ) : (
            <>Fiche pas encore vérifiée.</>
          )}{" "}
          Si vous pouvez, appelez avant de vous déplacer.
          {source && <span className="block text-encre-pale">{source}</span>}
        </span>
      </p>
    );
  }

  return (
    <p className={`flex items-start gap-1.5 text-xs leading-relaxed text-encre-pale ${className}`}>
      <BadgeCheck className="mt-px h-3.5 w-3.5 flex-shrink-0 text-sauge" aria-hidden />
      <span>
        <span className="font-semibold text-sauge">Vérifiée le {dateDuJour(action.verifie_le)}</span>
        {source && <> · {source}</>}
      </span>
    </p>
  );
}
