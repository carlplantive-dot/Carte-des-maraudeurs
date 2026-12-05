import { Phone, Siren } from "lucide-react";

/** Rappel des numéros d'urgence — présent partout où l'on parle de détresse. */
export default function BandeauUrgence({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-2xl border border-coeur/25 bg-coeur-pale px-4 py-3 text-sm text-coeur-fonce ${className}`} role="note">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <Siren className="h-4 w-4" aria-hidden />
          Danger, malaise, grand froid ?
        </span>
        <span className="flex flex-wrap gap-2">
          {[
            { n: "115", t: "Mise à l’abri" },
            { n: "15", t: "Urgence médicale" },
            { n: "112", t: "Tout téléphone" },
          ].map((u) => (
            <a
              key={u.n}
              href={`tel:${u.n}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-coeur px-3 py-1 font-bold text-white hover:bg-coeur-fonce"
            >
              <Phone className="h-3 w-3" aria-hidden />
              {u.n}
              <span className="font-semibold opacity-80">{u.t}</span>
            </a>
          ))}
        </span>
      </p>
    </div>
  );
}
