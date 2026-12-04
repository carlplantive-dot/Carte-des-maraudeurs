import { BadgeCheck } from "lucide-react";
import { dateDuJour } from "@/lib/format";
import { Maraude } from "@/types/maraude";

/** D'où vient l'information d'une fiche, et quand elle a été vérifiée. */
export default function SourceFiche({ action, className = "" }: { action: Maraude; className?: string }) {
  if (!action.source && !action.verifie_le) return null;
  return (
    <p className={`flex items-start gap-1.5 text-xs leading-relaxed text-encre-pale ${className}`}>
      <BadgeCheck className="mt-px h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
      <span>
        {action.source && (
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
        )}
        {action.source && action.verifie_le && " · "}
        {action.verifie_le && <>vérifié le {dateDuJour(action.verifie_le)}</>}
      </span>
    </p>
  );
}
