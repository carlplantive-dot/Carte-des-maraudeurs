"use client";

import { useId, useRef, useState } from "react";
import {
  BedDouble,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartHandshake,
  Info,
  Luggage,
  Mailbox,
  Phone,
  Scale,
  Shirt,
  ShowerHead,
  Sparkles,
  TriangleAlert,
  Utensils,
  Wifi,
  X,
  type LucideIcon,
} from "lucide-react";
import Icone from "@/components/Icone";
import { AIDES, aideDuService } from "@/lib/aides";
import { capitale } from "@/lib/format";
import { ServiceLieu } from "@/types/maraude";

/**
 * « Sur place » : les services d'un lieu en tuiles compactes ; un appui ouvre
 * le détail complet du service (description, horaires, modalités) dans un
 * panneau qui monte du bas de l'écran.
 */

/** Une icône plus parlante que celle du besoin, d'après le nom du service. */
const ICONES_PAR_NOM: [RegExp, LucideIcon][] = [
  [/juridique|droits?\b/i, Scale],
  [/activit|sport|sortie|atelier|cultur|bien-être/i, Sparkles],
  [/cours|\bfle\b|alphab/i, BookOpen],
  [/repas|déjeuner|dîner|petit[- ]d|collation|épicerie|colis/i, Utensils],
  [/domiciliation|courrier/i, Mailbox],
  [/douche|hygiène|toilettes/i, ShowerHead],
  [/laverie|vestiaire|vêtement/i, Shirt],
  [/bagagerie|consigne/i, Luggage],
  [/halte de nuit|héberg|dormir/i, BedDouble],
  [/ordinateur|wifi|internet|recharge|prises?\b|numérique/i, Wifi],
  [/accueil/i, HeartHandshake],
];

function IconeService({ service, className }: { service: ServiceLieu; className?: string }) {
  const parNom = ICONES_PAR_NOM.find(([motif]) => motif.test(service.nom))?.[1];
  if (parNom) {
    const IconeNom = parNom;
    return <IconeNom className={className} aria-hidden />;
  }
  const aide = aideDuService(service);
  return aide ? <Icone nom={AIDES[aide].icone} className={className} /> : <Sparkles className={className} aria-hidden />;
}

function couleurs(service: ServiceLieu): { color: string; bg: string } {
  const aide = aideDuService(service);
  return aide ? AIDES[aide] : { color: "#6D5F58", bg: "#FBF1E1" };
}

/** « Lun. 14h – 16h · ven. 10h – 12h » → une ligne par plage. */
function lignesHoraires(horaires: string): string[] {
  return horaires.split(/\s+·\s+/).map(capitale);
}

/** Le résumé d'une tuile : l'alerte, sinon les horaires, sinon la description. */
function Resume({ service }: { service: ServiceLieu }) {
  if (service.alerte) {
    return (
      <>
        <strong className="font-bold text-coeur-fonce">{service.alerte}</strong>
        {service.modalite && (
          <>
            <br />
            {service.modalite}
          </>
        )}
      </>
    );
  }
  if (service.horaires) {
    return (
      <>
        {lignesHoraires(service.horaires).map((l, i) => (
          <strong key={i} className="block font-bold text-encre">
            {l}
          </strong>
        ))}
        {service.modalite && <span className="block">{service.modalite}</span>}
      </>
    );
  }
  return <>{service.detail ?? service.modalite ?? null}</>;
}

/** « Mise à l'abri… : couverture, repas chaud, douche » → une phrase et une liste. */
function decouper(detail?: string): { phrase: string; elements: string[] } | null {
  if (!detail) return null;
  const m = detail.match(/^([^:]+?)\s*:\s*([^.:]+)\.?$/);
  if (!m) return null;
  const elements = m[2].split(/,\s*/).map((e) => e.trim()).filter(Boolean);
  return elements.length >= 3 ? { phrase: m[1], elements: elements.map(capitale) } : null;
}

/** La première phrase en gras, le reste à la suite. */
function Modalite({ texte }: { texte: string }) {
  const i = texte.indexOf(". ");
  if (i === -1) return <strong className="font-bold text-encre">{texte}</strong>;
  return (
    <>
      <strong className="font-bold text-encre">{texte.slice(0, i + 1)}</strong> {texte.slice(i + 2)}
    </>
  );
}

function DetailService({
  service,
  idTitre,
  precedent,
  suivant,
  onFermer,
  onAller,
}: {
  service: ServiceLieu;
  idTitre: string;
  precedent?: ServiceLieu;
  suivant?: ServiceLieu;
  onFermer: () => void;
  onAller: (pas: -1 | 1) => void;
}) {
  const { color, bg } = couleurs(service);
  const liste = decouper(service.detail);
  const appel115 = /\b115\b/.test(`${service.detail ?? ""} ${service.modalite ?? ""}`);
  return (
    <div className="flex flex-col gap-4 px-[18px] pb-[calc(22px+env(safe-area-inset-bottom))] pt-2.5 sm:px-6 sm:pb-6 sm:pt-5">
      <span className="h-[5px] w-10 self-center rounded-full bg-sable-fonce sm:hidden" aria-hidden />
      <div className="flex items-center gap-3">
        <span className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-[14px]" style={{ background: bg, color }}>
          <IconeService service={service} className="h-[22px] w-[22px]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-or-fonce">Sur place</span>
          <h2 id={idTitre} className="font-display text-2xl font-extrabold leading-[1.1] tracking-[-0.02em] text-encre">
            {service.nom}
          </h2>
        </span>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-creme-fonce text-encre hover:bg-sable"
          aria-label="Fermer"
        >
          <X className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>

      {service.alerte && (
        <p className="flex items-start gap-2.5 rounded-2xl bg-coeur-pale px-3.5 py-3 text-[15px] font-semibold leading-snug text-coeur-fonce">
          <TriangleAlert className="mt-px h-[18px] w-[18px] flex-shrink-0" aria-hidden />
          {service.alerte}
        </p>
      )}

      {liste ? (
        <>
          <p className="text-[16.5px] font-bold leading-[1.45] text-encre">{liste.phrase}</p>
          <ul className="flex flex-col gap-2 text-[15.5px] text-encre">
            {liste.elements.map((e) => (
              <li key={e} className="flex items-center gap-2.5">
                <Check className="h-[18px] w-[18px] flex-shrink-0 text-sauge" aria-hidden />
                {e}
              </li>
            ))}
          </ul>
        </>
      ) : (
        service.detail && <p className="text-[16px] leading-relaxed text-encre">{service.detail}</p>
      )}

      {service.horaires && (
        <p className="flex items-start gap-2.5 text-[15.5px] leading-snug text-encre">
          <Clock className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-or-fonce" aria-hidden />
          <span>
            {lignesHoraires(service.horaires).map((l, i) => (
              <span key={i} className="block font-bold">
                {l}
              </span>
            ))}
          </span>
        </p>
      )}

      {service.modalite && (
        <p className="flex gap-2.5 rounded-2xl border border-or-clair bg-or-pale p-3.5 text-[15px] leading-[1.45] text-encre-moyenne">
          <Info className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-or-fonce" aria-hidden />
          <span>
            <Modalite texte={service.modalite} />
          </span>
        </p>
      )}

      {!service.detail && !service.horaires && !service.modalite && !service.alerte && (
        <p className="text-[15px] text-encre-douce">Pas d’autre précision pour ce service : demandez sur place.</p>
      )}

      {appel115 && (
        <a
          href="tel:115"
          className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-coeur text-[16.5px] font-bold text-white shadow-[0_12px_26px_-16px_rgb(201_36_44/0.7)] hover:bg-coeur-fonce"
        >
          <Phone className="h-[19px] w-[19px]" aria-hidden />
          Appeler le 115
        </a>
      )}

      {(precedent || suivant) && (
        <nav aria-label="Autres services" className="flex justify-between gap-3 border-t border-sable pt-3 text-[14.5px] font-bold">
          {precedent ? (
            <button type="button" onClick={() => onAller(-1)} className="inline-flex min-w-0 items-center gap-1 py-1 text-left text-encre-douce hover:text-coeur">
              <ChevronLeft className="h-4 w-4 flex-shrink-0" aria-hidden />
              <span className="truncate">{precedent.nom}</span>
            </button>
          ) : (
            <span />
          )}
          {suivant && (
            <button type="button" onClick={() => onAller(1)} className="inline-flex min-w-0 items-center gap-1 py-1 text-right text-encre-douce hover:text-coeur">
              <span className="truncate">{suivant.nom}</span>
              <ChevronRight className="h-4 w-4 flex-shrink-0" aria-hidden />
            </button>
          )}
        </nav>
      )}
    </div>
  );
}

export default function ServicesSurPlace({ services, className = "" }: { services: ServiceLieu[]; className?: string }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const idTitre = useId();

  if (services.length === 0) return null;

  const ouvrir = (i: number) => {
    setIndex(i);
    if (!dialogue.current?.open) dialogue.current?.showModal();
  };
  const fermer = () => dialogue.current?.close();
  const service = index !== null ? services[index] : undefined;

  return (
    <>
      <ul className={`grid grid-cols-2 gap-2 ${className}`}>
        {services.map((s, i) => (
          <li key={`${s.nom}-${i}`} className="flex">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => ouvrir(i)}
              className={`flex w-full flex-col gap-1 rounded-2xl border p-3 text-left shadow-[0_8px_20px_-18px_rgb(57_48_46/0.5)] transition-colors hover:border-or ${
                s.alerte ? "border-coeur-bord bg-[#FFFBFA]" : "border-sable bg-papier"
              }`}
            >
              <span className="flex items-start gap-[7px] text-[15px] font-bold leading-[1.25] text-encre">
                <span className="mt-px flex-shrink-0" style={{ color: couleurs(s).color }}>
                  <IconeService service={s} className="h-[17px] w-[17px]" />
                </span>
                {s.nom}
              </span>
              <span className="line-clamp-3 text-[13.5px] leading-[1.35] text-encre-douce">
                <Resume service={s} />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogue}
        aria-labelledby={idTitre}
        onClose={() => setIndex(null)}
        onClick={(e) => {
          // Un appui sur le voile (hors du panneau) ferme le détail.
          if (e.target === e.currentTarget) fermer();
        }}
        className="mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-[26px] bg-papier text-encre shadow-[0_-18px_40px_-24px_rgb(21_32_59/0.6)] backdrop:bg-[rgb(21_32_59/0.48)] sm:m-auto sm:max-w-lg sm:rounded-[26px]"
      >
        {service && index !== null && (
          <DetailService
            service={service}
            idTitre={idTitre}
            precedent={services[index - 1]}
            suivant={services[index + 1]}
            onFermer={fermer}
            onAller={(pas) => setIndex(index + pas)}
          />
        )}
      </dialog>
    </>
  );
}
