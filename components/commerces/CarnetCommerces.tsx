"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, Store } from "lucide-react";
import MoyensContact from "@/components/ui/MoyensContact";
import { BadgeExemple } from "@/components/ui/Badges";
import { SourceInfo } from "@/components/ui/SourceFiche";
import { OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { puce } from "@/lib/styles";
import { Commerce, OffreCommerce } from "@/types/communaute";

export default function CarnetCommerces({ commerces }: { commerces: Commerce[] }) {
  const [offre, setOffre] = useState<OffreCommerce | null>(null);
  const offresPresentes = useMemo(
    () => (Object.keys(OFFRES_COMMERCE) as OffreCommerce[]).filter((o) => commerces.some((c) => c.offres.includes(o))),
    [commerces]
  );
  const affiches = offre ? commerces.filter((c) => c.offres.includes(offre)) : commerces;

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par façon d’aider">
        <button type="button" aria-pressed={offre === null} onClick={() => setOffre(null)} className={puce(offre === null)}>
          Tous
        </button>
        {offresPresentes.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={offre === o}
            onClick={() => setOffre(offre === o ? null : o)}
            className={puce(offre === o)}
            title={OFFRES_COMMERCE[o].detail}
          >
            {OFFRES_COMMERCE[o].libelle}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {affiches.map((c) => (
          <li key={c.id} className="flex flex-col rounded-3xl border border-sable bg-papier p-5 shadow-douce">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-or-pale text-or-fonce">
                <Store className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-xl font-semibold leading-tight">{c.nom}</h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-encre-douce">
                  {TYPES_COMMERCE[c.type]}
                  {c.exemple && <BadgeExemple />}
                </p>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {c.offres.map((o) => (
                <li key={o} className="rounded-full bg-or-pale px-2.5 py-1 text-xs font-bold text-or-fonce ring-1 ring-or/40" title={OFFRES_COMMERCE[o].detail}>
                  {OFFRES_COMMERCE[o].libelle}
                </li>
              ))}
            </ul>
            <p className="mt-3 flex-1 text-[15px] leading-relaxed text-encre-douce">{c.description}</p>
            <div className="mt-4 flex flex-col gap-1.5 text-sm text-encre">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
                {c.adresse}
              </p>
              {c.horaires && (
                <p className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
                  {c.horaires}
                </p>
              )}
            </div>
            <MoyensContact contact={c.contact} className="mt-3" />
            {c.lat !== undefined && (
              <Link href={`/carte?commerce=${encodeURIComponent(c.id)}`} className="mt-4 text-sm font-bold text-coeur hover:underline">
                Voir sur la carte
              </Link>
            )}
            <SourceInfo
              className="mt-4"
              source={c.exemple ? "Fiche d’illustration, écrite par l’équipe" : "Inscription du commerçant, relue par l’équipe"}
              mise_en_garde={c.exemple ? "Ce commerce est un exemple : il n’existe pas." : "Les offres sont déclarées par le commerçant : demandez sur place."}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
