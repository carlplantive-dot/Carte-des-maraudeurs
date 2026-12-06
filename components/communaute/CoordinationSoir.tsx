"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ChevronDown, HandHelping, Map as MapIcon, MessageSquare, Moon, Phone, Route, Soup, TriangleAlert, Users, X } from "lucide-react";
import { ListeASuivre } from "@/components/communaute/Coordination";
import { etatRepas, type EquipeSoir, type EtatRepas, heureCourte, minutesParis } from "@/data/coordination";
import { AXES, COURT_ZONE, HAUTEUR_SCHEMA as H, LARGEUR_SCHEMA as L, SEINE, ZONES, type Zone, type ZoneId } from "@/data/zones";
import type { RepasDuJour, Tournee } from "@/lib/echanges";
import { EtatSuivi, Message } from "@/types/communaute";

/**
 * Coordination solidaire : la soirée en un coup d'œil (zones couvertes,
 * repas du jour), et les deux gestes de terrain, signaler un besoin et
 * annoncer son itinéraire. Tout se fait au pouce, avec de gros boutons.
 */

// ── Le schéma des zones ──────────────────────────────────────────────────────

export function CarteZones({
  couleurs = {},
  itineraires = [],
  numeros = [],
  couleurNumeros = "#15203B",
  onZone,
  className = "",
}: {
  couleurs?: Partial<Record<ZoneId, string>>;
  itineraires?: { couleur: string; zones: ZoneId[] }[];
  /** Annonce en cours : l'ordre de passage, numéroté. */
  numeros?: ZoneId[];
  couleurNumeros?: string;
  onZone?: (z: ZoneId) => void;
  className?: string;
}) {
  const motif = `hachures-${useId().replace(/:/g, "")}`;
  const centre = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, Zone>;
  return (
    <svg viewBox={`0 0 ${L} ${H}`} className={`block h-auto w-full ${className}`} role={onZone ? "group" : "img"} aria-label="Schéma des zones du secteur">
      <defs>
        <pattern id={motif} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="#F4EEE4" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#DCCDB5" strokeWidth="2.4" />
        </pattern>
      </defs>
      <rect width={L} height={H} fill="#FFFFFF" />
      <path d={SEINE} fill="#CFE0EC" />
      {ZONES.map((z) => {
        const c = couleurs[z.id];
        const choisie = numeros.includes(z.id);
        const fond = choisie ? couleurNumeros : c;
        return (
          <path
            key={z.id}
            d={z.d}
            fill={fond ?? `url(#${motif})`}
            fillOpacity={fond ? (choisie ? 0.32 : 0.26) : 1}
            stroke="#FFFFFF"
            strokeWidth="2.5"
            role={onZone ? "button" : undefined}
            tabIndex={onZone ? 0 : undefined}
            aria-label={onZone ? `${z.nom}${choisie ? `, étape ${numeros.indexOf(z.id) + 1}` : ""}` : undefined}
            aria-pressed={onZone ? choisie : undefined}
            onClick={onZone ? () => onZone(z.id) : undefined}
            onKeyDown={
              onZone
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onZone(z.id);
                    }
                  }
                : undefined
            }
            className={onZone ? "cursor-pointer outline-none focus-visible:stroke-or" : undefined}
          />
        );
      })}
      {AXES.map((a) => (
        <polyline key={a.nom} points={a.points} fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" pointerEvents="none" />
      ))}
      {itineraires.map((it, i) =>
        it.zones.length > 1 ? (
          <polyline
            key={i}
            points={it.zones.map((z) => `${centre[z].x},${centre[z].y + 9}`).join(" ")}
            fill="none"
            stroke={it.couleur}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
        ) : null
      )}
      {ZONES.map((z) => (
        <text
          key={z.id}
          x={z.x}
          y={z.y}
          textAnchor="middle"
          fontFamily="var(--font-source), sans-serif"
          fontSize="11.5"
          fontWeight="700"
          fill={couleurs[z.id] || numeros.includes(z.id) ? "#2A2321" : "#8A7B72"}
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeOpacity="0.75"
          paintOrder="stroke"
          pointerEvents="none"
        >
          {z.court}
        </text>
      ))}
      {numeros.map((z, i) => (
        <g key={z} pointerEvents="none">
          <circle cx={centre[z].x} cy={centre[z].y + 12} r="9" fill={couleurNumeros} stroke="#fff" strokeWidth="2" />
          <text x={centre[z].x} y={centre[z].y + 16} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── Les repas ────────────────────────────────────────────────────────────────

const LIBELLE_ETAT: Record<EtatRepas, { texte: string; couleur: string }> = {
  encours: { texte: "En cours", couleur: "#2C5A3B" },
  avenir: { texte: "À venir", couleur: "#94650C" },
  fini: { texte: "Terminé", couleur: "#9A8B82" },
  inconnu: { texte: "Voir la fiche", couleur: "#6D5F58" },
};

function horaire(r: RepasDuJour): string {
  if (!r.debut) return "Horaires sur la fiche";
  return r.fin ? `${heureCourte(r.debut)} – ${heureCourte(r.fin)}` : `dès ${heureCourte(r.debut)}`;
}

/** Ce qu'on peut proposer tout de suite à quelqu'un qui a faim. */
function maintenantPourManger(repas: RepasDuJour[], minutes: number) {
  const enCours = repas.filter((r) => etatRepas(r, minutes) === "encours");
  const prochain = repas.find((r) => etatRepas(r, minutes) === "avenir");
  return { enCours, prochain };
}

function CarteFaim({ repas, minutes }: { repas: RepasDuJour[]; minutes: number }) {
  const { enCours, prochain } = maintenantPourManger(repas, minutes);
  const premier = enCours[0];
  return (
    <div className="rounded-2xl bg-nuit px-4 py-3.5 text-white">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-or">Quelqu’un a faim, maintenant ?</p>
      {premier ? (
        <Link href={`/action/${premier.id}`} className="mt-1 block">
          <span className="block font-display text-[18px] font-extrabold leading-tight">{premier.nom}</span>
          <span className="block text-[14.5px] text-nuit-texte">
            {premier.lieu} · jusqu’à {heureCourte(premier.fin) || "la fin du service"}
            {enCours.length > 1 && ` · et ${enCours.length - 1} autre${enCours.length > 2 ? "s" : ""} en cours`}
          </span>
        </Link>
      ) : prochain ? (
        <Link href={`/action/${prochain.id}`} className="mt-1 block">
          <span className="block font-display text-[18px] font-extrabold leading-tight">
            {heureCourte(prochain.debut)} · {prochain.nom}
          </span>
          <span className="block text-[14.5px] text-nuit-texte">{prochain.lieu}</span>
        </Link>
      ) : (
        <p className="mt-1 text-[15px] leading-snug text-nuit-lien">Plus de repas prévu aujourd’hui dans le secteur. Le 115 peut orienter.</p>
      )}
    </div>
  );
}

const ORDRE_ETATS: EtatRepas[] = ["encours", "avenir", "inconnu", "fini"];

function LigneRepas({ r, etat, premiere }: { r: RepasDuJour; etat: EtatRepas; premiere: boolean }) {
  const e = LIBELLE_ETAT[etat];
  return (
    <li className={premiere ? "" : "border-t border-sable"}>
      <Link href={`/action/${r.id}`} className={`flex items-center gap-3 px-3.5 py-2.5 hover:bg-creme ${etat === "fini" ? "opacity-55" : ""}`}>
        <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[13.5px] font-semibold text-encre-douce">{horaire(r)}</span>
          <span className="text-[15.5px] font-bold leading-snug text-encre">{r.nom}</span>
          <span className="truncate text-[13.5px] text-encre-douce">{r.lieu}</span>
        </span>
        <span className="flex-shrink-0 text-[13px] font-bold" style={{ color: e.couleur }}>
          {e.texte}
        </span>
      </Link>
    </li>
  );
}

/** Les repas servis aujourd'hui : ce qui sert encore d'abord, ce qui est fini replié. */
function SectionRepas({ repas, maintenant }: { repas: RepasDuJour[]; maintenant: number | null }) {
  const minutes = maintenant ? minutesParis(maintenant) : 0;
  const etat = (r: RepasDuJour): EtatRepas => (maintenant ? etatRepas(r, minutes) : "inconnu");
  const ordonnes = [...repas].sort((a, b) => ORDRE_ETATS.indexOf(etat(a)) - ORDRE_ETATS.indexOf(etat(b)));
  const restants = ordonnes.filter((r) => etat(r) !== "fini");
  const finis = ordonnes.filter((r) => etat(r) === "fini");
  return (
    <section aria-labelledby="titre-repas" className="flex flex-col gap-2.5">
      <TitreSection id="titre-repas" icone={<Soup className="h-[18px] w-[18px]" aria-hidden />} couleur="#C27C12" fond="#FDF2DE" compte={`${repas.length} aujourd’hui`}>
        Repas servis
      </TitreSection>
      {maintenant && <CarteFaim repas={repas} minutes={minutes} />}
      {repas.length === 0 ? (
        <p className="rounded-2xl border border-sable bg-papier px-4 py-4 text-[15px] text-encre-douce">Aucun repas connu aujourd’hui dans les fiches.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-sable bg-papier">
          {restants.length > 0 && (
            <ul>
              {restants.map((r, i) => (
                <LigneRepas key={r.id} r={r} etat={etat(r)} premiere={i === 0} />
              ))}
            </ul>
          )}
          {finis.length > 0 && (
            <details className={`group ${restants.length ? "border-t border-sable" : ""}`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[14px] font-bold text-encre-douce [&::-webkit-details-marker]:hidden">
                {finis.length} repas terminé{finis.length > 1 ? "s" : ""}
                <ChevronDown className="h-[18px] w-[18px] transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="border-t border-sable">
                {finis.map((r, i) => (
                  <LigneRepas key={r.id} r={r} etat="fini" premiere={i === 0} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

// ── Ce soir ──────────────────────────────────────────────────────────────────

interface Couverture {
  equipes: EquipeSoir[];
  couleurs: Partial<Record<ZoneId, string>>;
  sansPassage: Zone[];
}

function TitreSection({
  id,
  icone,
  couleur,
  fond,
  compte,
  children,
}: {
  id: string;
  icone: React.ReactNode;
  couleur: string;
  fond: string;
  compte?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[10px]" style={{ background: fond, color: couleur }}>
        {icone}
      </span>
      <h2 id={id} className="min-w-0 flex-1 font-display text-[18px] font-extrabold leading-tight text-encre">
        {children}
      </h2>
      {compte && <span className="flex-shrink-0 text-[14px] font-bold text-encre-douce">{compte}</span>}
    </div>
  );
}

function SansPassage({ zones }: { zones: Zone[] }) {
  if (zones.length === ZONES.length)
    return <p className="px-1 text-[14.5px] leading-snug text-encre-douce">Aucun itinéraire annoncé pour l’instant : les zones se colorent au fil des annonces.</p>;
  if (zones.length === 0) return <p className="px-1 text-[14.5px] font-semibold text-sauge-fonce">Toutes les zones ont une équipe ce soir.</p>;
  return (
    <p className="rounded-xl border border-coeur-bord bg-[#FFF4F2] px-3 py-2 text-[14.5px] leading-snug text-coeur-fonce">
      <strong>Sans passage annoncé :</strong> {zones.map((z) => z.court).join(", ")}.
    </p>
  );
}

/**
 * L'onglet « Ce soir » : les zones couvertes, les maraudes du soir et les
 * repas servis aujourd'hui, sur une seule page. Une urgence que personne n'a
 * encore prise passe avant tout.
 */
export function OngletSoir({
  couverture,
  tournees,
  repas,
  urgentes,
  maintenant,
  onItineraire,
  onEtat,
  enCours,
}: {
  couverture: Couverture;
  tournees: Tournee[];
  repas: RepasDuJour[];
  urgentes: Message[];
  maintenant: number | null;
  onItineraire: () => void;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  enCours: string | null;
}) {
  const couvertes = ZONES.length - couverture.sansPassage.length;
  return (
    <div className="mx-auto grid max-w-[760px] grid-cols-[minmax(0,1fr)] gap-5 lg:max-w-[1120px] lg:grid-cols-2 lg:items-start lg:gap-6">
      {urgentes.length > 0 && (
        <div className="lg:col-span-2">
          <ListeASuivre messages={urgentes} maintenant={maintenant} onEtat={onEtat} enCours={enCours} />
        </div>
      )}

      <section aria-labelledby="titre-zones" className="flex flex-col gap-2.5">
        <TitreSection
          id="titre-zones"
          icone={<MapIcon className="h-[18px] w-[18px]" aria-hidden />}
          couleur="#24577E"
          fond="#E4EEF6"
          compte={<span className={couvertes === ZONES.length ? "text-sauge-fonce" : ""}>{couvertes} sur {ZONES.length}</span>}
        >
          Zones couvertes ce soir
        </TitreSection>
        <div className="overflow-hidden rounded-[20px] border border-sable bg-papier">
          <div className="mx-auto w-full lg:max-w-[430px]">
            <CarteZones couleurs={couverture.couleurs} itineraires={couverture.equipes} />
          </div>
          {couverture.equipes.length > 0 && (
            <ul className="border-t border-sable px-3.5">
              {couverture.equipes.map((e, i) => (
                <li key={e.nom} className={`flex items-start gap-2.5 py-2.5 ${i ? "border-t border-sable" : ""}`}>
                  <span className="mt-1 h-3.5 w-3.5 flex-shrink-0 rounded" style={{ background: e.couleur }} aria-hidden />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-baseline justify-between gap-2">
                      <strong className="truncate font-display text-[15.5px] text-encre">{e.nom}</strong>
                      {e.depart && <span className="flex-shrink-0 text-[13.5px] font-bold text-or-sombre">{heureCourte(e.depart)}</span>}
                    </span>
                    <span className="text-[14px] leading-snug text-encre-douce">{e.zones.map((z) => COURT_ZONE[z]).join(" → ")}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <SansPassage zones={couverture.sansPassage} />
        <button
          type="button"
          onClick={onItineraire}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-or text-[16px] font-bold text-nuit transition-colors hover:bg-or-vif"
        >
          <Route className="h-5 w-5" aria-hidden />
          Annoncer mon itinéraire
        </button>
        <p className="px-1 text-[13px] text-encre-pale">Un itinéraire annoncé est un plan, pas une position : personne n’est suivi.</p>
      </section>

      <div className="flex flex-col gap-5">
        <section aria-labelledby="titre-maraudes" className="flex flex-col gap-2.5">
          <TitreSection
            id="titre-maraudes"
            icone={<Moon className="h-[18px] w-[18px]" aria-hidden />}
            couleur="#15203B"
            fond="#E6E8F0"
            compte={tournees.length > 0 ? `${tournees.length} prévue${tournees.length > 1 ? "s" : ""}` : undefined}
          >
            Maraudes du soir
          </TitreSection>
          {tournees.length === 0 ? (
            <p className="rounded-2xl border border-sable bg-papier px-4 py-3.5 text-[14.5px] text-encre-douce">Aucune maraude des fiches n’a d’horaire connu ce soir. Les équipes qui annoncent leur itinéraire apparaissent sur la carte des zones.</p>
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-sable bg-papier">
              {tournees.map((t, i) => (
                <li key={t.id} className={i ? "border-t border-sable" : ""}>
                  <Link href={`/action/${t.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-creme">
                    <span className="w-[54px] flex-shrink-0 font-display text-[16px] font-extrabold text-encre">{t.heure}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold text-encre">{t.lieu}</span>
                      <span className="truncate text-[13px] text-encre-douce">{t.association}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/echanges/coordination/contacts"
            className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-sable-fonce bg-papier text-[14.5px] font-bold text-encre hover:border-or"
          >
            <Users className="h-[18px] w-[18px]" aria-hidden />
            Contacts des maraudes et associations
          </Link>
        </section>

        <SectionRepas repas={repas} maintenant={maintenant} />
      </div>
    </div>
  );
}

/** En bas des onglets : les deux gestes de terrain, au pouce. */
export function BarreGestes({ onBesoin, onEcrire }: { onBesoin: () => void; onEcrire: () => void }) {
  return (
    <div className="flex-shrink-0 border-t border-sable bg-papier px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 lg:px-6 lg:pb-3.5">
      <div className="mx-auto flex max-w-[760px] gap-2">
        <button
          type="button"
          onClick={onBesoin}
          className="flex h-14 flex-[1.5] items-center justify-center gap-2 rounded-2xl bg-coeur text-[16.5px] font-bold text-white shadow-[0_10px_22px_-14px_rgb(201_36_44/0.8)] transition-colors hover:bg-coeur-fonce"
        >
          <HandHelping className="h-[22px] w-[22px]" aria-hidden />
          Signaler un besoin
        </button>
        <button
          type="button"
          onClick={onEcrire}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-nuit text-[16px] font-bold text-white transition-colors hover:bg-nuit-claire"
        >
          <MessageSquare className="h-5 w-5" aria-hidden />
          Écrire
        </button>
      </div>
    </div>
  );
}

// ── Les feuilles : signaler un besoin, annoncer son itinéraire ───────────────

export interface Identite {
  auteur: string;
  organisation?: string;
}

function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [onFermer]);
  return (
    <div className="fixed inset-0 z-[1400] flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label={titre}>
      <button type="button" className="absolute inset-0 bg-nuit/50" onClick={onFermer} aria-label="Fermer" tabIndex={-1} />
      <div className="animate-apparition relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-[26px] bg-papier px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 lg:rounded-[26px] lg:pb-5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="font-display text-[21px] font-extrabold text-encre">{titre}</h2>
          <button type="button" onClick={onFermer} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-creme" aria-label="Fermer">
            <X className="h-6 w-6 text-encre-douce" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const CHAMP =
  "block h-[52px] w-full rounded-2xl border border-sable-fonce bg-creme px-4 text-[16.5px] text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";

function ChampsIdentite({ identite, onIdentite }: { identite: Identite; onIdentite: (i: Identite) => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-or-clair bg-or-pale p-3">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-or-fonce">Une seule fois : qui écrit ?</p>
      <input
        value={identite.auteur}
        onChange={(e) => onIdentite({ ...identite, auteur: e.target.value })}
        placeholder="Votre prénom"
        autoComplete="given-name"
        maxLength={40}
        className={CHAMP}
        aria-label="Votre prénom"
      />
      <input
        value={identite.organisation ?? ""}
        onChange={(e) => onIdentite({ ...identite, organisation: e.target.value })}
        placeholder="Votre maraude ou structure (facultatif)"
        maxLength={60}
        className={CHAMP}
        aria-label="Votre maraude ou structure"
      />
    </div>
  );
}

const BESOINS = ["Repas", "Boisson chaude", "Duvet ou couverture", "Vêtements chauds", "Hygiène", "Soins", "Écoute", "Mise à l’abri"];

const APPELS = [
  { numero: "15", libelle: "Samu" },
  { numero: "115", libelle: "Samu social" },
  { numero: "112", libelle: "Urgences" },
];

export function FeuilleBesoin({
  besoinIdentite,
  onFermer,
  onEnvoyer,
}: {
  /** Null : le prénom est demandé dans la feuille. */
  besoinIdentite: boolean;
  onFermer: () => void;
  onEnvoyer: (corps: { type: "besoin" | "urgence"; lieu: string; texte: string }, identite?: Identite) => Promise<string | null>;
}) {
  const [lieu, setLieu] = useState("");
  const [choisis, setChoisis] = useState<string[]>([]);
  const [precision, setPrecision] = useState("");
  const [danger, setDanger] = useState(false);
  const [identite, setIdentite] = useState<Identite>({ auteur: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const envoyer = async () => {
    setErreur(null);
    if (lieu.trim().length < 3) return setErreur("Indiquez où : une rue, un repère.");
    if (!choisis.length && precision.trim().length < 2) return setErreur("Touchez ce qu’il faut, ou écrivez-le.");
    if (besoinIdentite && identite.auteur.trim().length < 2) return setErreur("Indiquez votre prénom.");
    const quoi = choisis.join(", ").toLowerCase();
    const texte = `${lieu.trim()} : ${[quoi, precision.trim()].filter(Boolean).join(". ")}`;
    setEnvoi(true);
    const e = await onEnvoyer({ type: danger ? "urgence" : "besoin", lieu: lieu.trim(), texte }, besoinIdentite ? identite : undefined);
    setEnvoi(false);
    if (e) setErreur(e);
  };

  return (
    <Feuille titre="Signaler un besoin" onFermer={onFermer}>
      <div className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-bold text-encre">Où ?</span>
          <input value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Ex. devant Saint-Merri, rue de la Verrerie" maxLength={100} className={CHAMP} />
        </label>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[15px] font-bold text-encre">Ce qu’il faut</legend>
          <div className="flex flex-wrap gap-2">
            {BESOINS.map((b) => {
              const actif = choisis.includes(b);
              return (
                <button
                  key={b}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => setChoisis((l) => (actif ? l.filter((x) => x !== b) : [...l, b]))}
                  className={`h-11 rounded-full border-[1.5px] px-4 text-[15px] font-bold transition-colors ${
                    actif ? "border-[#5F4683] bg-[#EFE9F6] text-[#5F4683]" : "border-sable-fonce bg-papier text-encre"
                  }`}
                >
                  {b}
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-bold text-encre">
            Précision <span className="font-semibold text-encre-pale">(facultatif)</span>
          </span>
          <input value={precision} onChange={(e) => setPrecision(e.target.value)} placeholder="Ex. pointure 43, deux personnes" maxLength={300} className={CHAMP} />
        </label>
        <button
          type="button"
          aria-pressed={danger}
          onClick={() => setDanger((d) => !d)}
          className={`flex min-h-[52px] items-center gap-3 rounded-2xl border-[1.5px] px-3.5 text-left transition-colors ${
            danger ? "border-coeur bg-[#FFF4F2]" : "border-sable-fonce bg-papier"
          }`}
        >
          <TriangleAlert className={`h-6 w-6 flex-shrink-0 ${danger ? "text-coeur" : "text-encre-douce"}`} aria-hidden />
          <span className="flex-1 text-[15.5px] font-bold text-encre">Danger pour la vie ?</span>
          <span className={`flex h-7 w-12 flex-shrink-0 items-center rounded-full p-0.5 transition-colors ${danger ? "bg-coeur" : "bg-sable-fonce"}`} aria-hidden>
            <span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${danger ? "translate-x-5" : ""}`} />
          </span>
        </button>
        {danger && (
          <div className="flex flex-col gap-2">
            <p className="text-[14.5px] font-bold text-coeur-fonce">Appelez d’abord les secours, puis prévenez les équipes.</p>
            <div className="grid grid-cols-3 gap-2">
              {APPELS.map((a) => (
                <a
                  key={a.numero}
                  href={`tel:${a.numero}`}
                  className="flex h-16 flex-col items-center justify-center rounded-2xl bg-coeur text-white hover:bg-coeur-fonce"
                >
                  <span className="flex items-center gap-1.5 font-display text-[22px] font-extrabold leading-none">
                    <Phone className="h-4 w-4" aria-hidden />
                    {a.numero}
                  </span>
                  <span className="text-[12.5px] font-semibold text-white/85">{a.libelle}</span>
                </a>
              ))}
            </div>
          </div>
        )}
        {besoinIdentite && <ChampsIdentite identite={identite} onIdentite={setIdentite} />}
        <p className="text-[13.5px] text-encre-douce">Ni nom, ni photo, ni détail de santé de la personne.</p>
        {erreur && (
          <p role="alert" className="text-[14.5px] font-semibold text-coeur-fonce">
            {erreur}
          </p>
        )}
        <button
          type="button"
          onClick={envoyer}
          disabled={envoi}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-coeur text-[17px] font-bold text-white transition-colors hover:bg-coeur-fonce disabled:opacity-60"
        >
          <HandHelping className="h-[22px] w-[22px]" aria-hidden />
          Prévenir les équipes
        </button>
      </div>
    </Feuille>
  );
}

const DEPARTS = ["18:00", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00", "23:00"];

export function FeuilleItineraire({
  besoinIdentite,
  onFermer,
  onEnvoyer,
}: {
  besoinIdentite: boolean;
  onFermer: () => void;
  onEnvoyer: (corps: { type: "trajet"; zones: ZoneId[]; depart?: string; texte: string }, identite?: Identite) => Promise<string | null>;
}) {
  const [depart, setDepart] = useState<string | null>(null);
  const [zones, setZones] = useState<ZoneId[]>([]);
  const [identite, setIdentite] = useState<Identite>({ auteur: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const basculer = (z: ZoneId) => setZones((l) => (l.includes(z) ? l.filter((x) => x !== z) : [...l, z]));
  const resume = [depart ? `Départ ${heureCourte(depart)}` : null, zones.map((z) => COURT_ZONE[z]).join(" → ") || null].filter(Boolean).join(" · ");

  const envoyer = async () => {
    setErreur(null);
    if (!zones.length) return setErreur("Touchez au moins une zone sur le schéma.");
    if (besoinIdentite && identite.auteur.trim().length < 2) return setErreur("Indiquez votre prénom.");
    setEnvoi(true);
    const e = await onEnvoyer({ type: "trajet", zones, depart: depart ?? undefined, texte: resume }, besoinIdentite ? identite : undefined);
    setEnvoi(false);
    if (e) setErreur(e);
  };

  return (
    <Feuille titre="Mon itinéraire ce soir" onFermer={onFermer}>
      <div className="flex flex-col gap-3.5">
        <div>
          <p className="mb-1.5 text-[15px] font-bold text-encre">Départ</p>
          <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4">
            {DEPARTS.map((h) => {
              const actif = depart === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => setDepart(actif ? null : h)}
                  className={`h-11 flex-shrink-0 rounded-full border-[1.5px] px-4 text-[15px] font-bold transition-colors ${
                    actif ? "border-nuit bg-nuit text-white" : "border-sable-fonce bg-papier text-encre"
                  }`}
                >
                  {heureCourte(h)}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <p className="text-[15px] font-bold text-encre">Touchez les zones dans l’ordre</p>
            {zones.length > 0 && (
              <button type="button" onClick={() => setZones([])} className="text-[14px] font-bold text-coeur">
                Effacer
              </button>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-sable">
            <CarteZones numeros={zones} couleurNumeros="#C27C12" onZone={basculer} />
          </div>
        </div>
        {resume && <p className="rounded-xl bg-creme px-3.5 py-2.5 text-[15.5px] font-semibold leading-snug text-encre">{resume}</p>}
        {besoinIdentite && <ChampsIdentite identite={identite} onIdentite={setIdentite} />}
        <p className="text-[13.5px] text-encre-douce">C’est un plan, pas une position : personne n’est suivi.</p>
        {erreur && (
          <p role="alert" className="text-[14.5px] font-semibold text-coeur-fonce">
            {erreur}
          </p>
        )}
        <button
          type="button"
          onClick={envoyer}
          disabled={envoi}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-or text-[17px] font-bold text-nuit transition-colors hover:bg-or-vif disabled:opacity-60"
        >
          <Route className="h-5 w-5" aria-hidden />
          Annoncer aux équipes
        </button>
      </div>
    </Feuille>
  );
}
