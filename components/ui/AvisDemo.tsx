import { Info } from "lucide-react";

/**
 * Prévient quand les contributions ne sont pas conservées durablement
 * (aucune base configurée sur un hébergement sans disque persistant).
 */
export default function AvisDemo({ persistant }: { persistant: boolean }) {
  if (persistant) return null;
  return (
    <p className="flex items-start gap-2 rounded-2xl border border-dashed border-or bg-or-pale px-4 py-3 text-sm text-or-fonce">
      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
      <span>
        <strong>Mode démonstration :</strong> la base de données n’est pas encore branchée, les contributions déposées
        ici peuvent être effacées à tout moment.
      </span>
    </p>
  );
}
