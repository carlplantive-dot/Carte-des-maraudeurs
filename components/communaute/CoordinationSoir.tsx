"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, HandHelping, KeyRound, Lock, MapPin, Phone, Route, Soup, TriangleAlert, Users, WifiOff } from "lucide-react";
import { type ElementSuivi, ListeASuivre } from "@/components/communaute/Coordination";
import Feuille from "@/components/ui/Feuille";
import { etatRepas, type EquipeSoir, heureCourte, minutesParis } from "@/data/coordination";
import { AXES, COURT_ZONE, HAUTEUR_SCHEMA as H, LARGEUR_SCHEMA as L, NOM_ZONE, SEINE, ZONES, type Zone, type ZoneId } from "@/data/zones";
import { requete } from "@/lib/client/requete";
import type { RepasDuJour, Tournee } from "@/lib/echanges";
import type { DonneesCoordination, EtatSuivi, Message, SignalementEquipes, SuiviSignalements } from "@/types/communaute";

/**
 * Coordination solidaire, l'onglet « Ce soir » : qui passe où, ce qui reste
 * à suivre, où manger. Et les feuilles des gestes de terrain : partir en
 * maraude, signaler un besoin, voir une zone, entrer le code d'équipe.
 * Pensé pour servir dehors, la nuit, d'une main.
 */

// ── Le schéma des zones ──────────────────────────────────────────────────────

/** Une couleur d'équipe éclaircie sur fond blanc (« #2F6E9E » → bleu pâle). */
function teinte(hex: string, part: number): string {
  const n = parseInt(hex.slice(1), 16);
  const canal = (decalage: number) => Math.round(((n >> decalage) & 255) * part + 255 * (1 - part));
  return `rgb(${canal(16)} ${canal(8)} ${canal(0)})`;
}

const CENTRE = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, Zone>;

/** « toujours » : noms écrits ; « grand » : seulement sur ordinateur ; « jamais » : la mini-carte. */
type Etiquettes = "toujours" | "grand" | "jamais";

export function CarteZones({
  theme = "clair",
  couleurs = {},
  numeros = [],
  marqueurs = {},
  itineraires = [],
  zoneActive,
  etiquettes = "toujours",
  selection = false,
  onZone,
  titre = "Schéma des zones du secteur",
  className = "",
}: {
  theme?: "clair" | "nuit";
  /** Les zones couvertes, à la couleur de l'équipe (sur la nuit : « déjà couvert »). */
  couleurs?: Partial<Record<ZoneId, string>>;
  /** Un itinéraire en cours d'annonce : les zones dans l'ordre, numérotées. */
  numeros?: ZoneId[];
  /** Une pastille dans la zone : quelque chose à suivre. */
  marqueurs?: Partial<Record<ZoneId, string>>;
  itineraires?: { couleur: string; zones: ZoneId[] }[];
  zoneActive?: ZoneId;
  etiquettes?: Etiquettes;
  /** Les zones se cochent (annonce d'un itinéraire). */
  selection?: boolean;
  onZone?: (z: ZoneId) => void;
  titre?: string;
  className?: string;
}) {
  const nuit = theme === "nuit";
  const classeNoms = etiquettes === "grand" ? "hidden lg:inline" : undefined;
  const classeMini = etiquettes === "grand" ? "lg:hidden" : undefined;
  const avecNoms = etiquettes !== "jamais";
  const avecMini = etiquettes !== "toujours";

  const fond = (z: ZoneId) => {
    if (numeros.includes(z)) return "#EEBA4A";
    const c = couleurs[z];
    if (nuit) return c ? "#2B5A86" : "#22305A";
    return c ? teinte(c, 0.36) : "#F4EADA";
  };
  const encre = (z: ZoneId) => {
    if (numeros.includes(z)) return "#15203B";
    if (nuit) return couleurs[z] ? "#E4E8F1" : "#9AA6C2";
    return couleurs[z] || zoneActive === z ? "#15203B" : "#7A6C64";
  };

  return (
    <svg viewBox={`0 0 ${L} ${H}`} className={`block h-auto w-full ${className}`} role={onZone ? "group" : "img"} aria-label={titre}>
      <rect width={L} height={H} fill={nuit ? "#0B1428" : "#FFFFFF"} />
      <path d={SEINE} fill={nuit ? "#16294A" : "#D3E2EE"} />
      {ZONES.map((z) => {
        const etape = numeros.indexOf(z.id);
        return (
          <path
            key={z.id}
            d={z.d}
            fill={fond(z.id)}
            stroke={nuit ? "#0B1428" : "#FFFFFF"}
            strokeWidth="3.5"
            strokeLinejoin="round"
            role={onZone ? "button" : undefined}
            tabIndex={onZone ? 0 : undefined}
            aria-label={onZone ? `${z.nom}${etape >= 0 ? `, étape ${etape + 1}` : ""}` : undefined}
            aria-pressed={onZone && selection ? etape >= 0 : undefined}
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
            className={onZone ? "cursor-pointer outline-none transition-[fill] focus-visible:stroke-or" : undefined}
          />
        );
      })}
      {zoneActive && (
        <path d={CENTRE[zoneActive].d} fill="none" stroke={nuit ? "#EEBA4A" : "#15203B"} strokeWidth="5" strokeLinejoin="round" pointerEvents="none" />
      )}
      {avecNoms && (
        <g className={classeNoms} pointerEvents="none">
          {!nuit &&
            AXES.map((a) => <polyline key={a.nom} points={a.points} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" opacity="0.7" />)}
          {itineraires.map((it, i) =>
            it.zones.length > 1 ? (
              <polyline
                key={i}
                points={it.zones.map((z) => `${CENTRE[z].x},${CENTRE[z].y + 13}`).join(" ")}
                fill="none"
                stroke={it.couleur}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1 7"
              />
            ) : null
          )}
          {ZONES.map((z) => {
            const etape = numeros.indexOf(z.id);
            return (
              <text
                key={z.id}
                x={z.x}
                y={etape >= 0 ? z.y + 17 : z.y + 5}
                textAnchor="middle"
                fontFamily="var(--font-source), sans-serif"
                fontSize="15"
                fontWeight={zoneActive === z.id ? 800 : 700}
                fill={encre(z.id)}
                stroke={nuit ? "none" : "#FFFFFF"}
                strokeWidth="3"
                strokeOpacity="0.6"
                paintOrder="stroke"
              >
                {z.court}
              </text>
            );
          })}
          {ZONES.map((z) =>
            marqueurs[z.id] && !numeros.includes(z.id) ? (
              <circle key={z.id} cx={z.x} cy={z.y - 15} r="7" fill={marqueurs[z.id]} stroke="#FFFFFF" strokeWidth="2.5" />
            ) : null
          )}
        </g>
      )}
      {avecMini && (
        <g className={classeMini} pointerEvents="none">
          {ZONES.map((z) =>
            marqueurs[z.id] ? <circle key={z.id} cx={z.x} cy={z.y} r="17" fill={marqueurs[z.id]} stroke="#FFFFFF" strokeWidth="5" /> : null
          )}
        </g>
      )}
      {numeros.map((z, i) => (
        <g key={z} pointerEvents="none">
          <circle cx={CENTRE[z].x} cy={CENTRE[z].y - 12} r="14" fill="#15203B" />
          <text
            x={CENTRE[z].x}
            y={CENTRE[z].y - 6}
            textAnchor="middle"
            fontFamily="var(--font-jakarta), sans-serif"
            fontSize="16"
            fontWeight="800"
            fill="#EEBA4A"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── Petits morceaux ──────────────────────────────────────────────────────────

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" });
const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" });

/** « 20 h 40 », à Paris. */
export function heureParis(instant: number): string {
  return heureCourte(formatHeure.format(new Date(instant)));
}

function jourEtHeure(instant: number): string {
  const jour = formatJour.format(new Date(instant));
  return `${jour.charAt(0).toUpperCase()}${jour.slice(1)} · ${heureParis(instant)}`;
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/** « Louvre, Pont-Neuf, les îles, la rive gauche » : ce qui n'a pas encore d'équipe. */
const GROUPES: { nom: string; zones: ZoneId[] }[] = [
  { nom: "les îles", zones: ["palais", "notredame", "louis"] },
  { nom: "la rive gauche", zones: ["stmichel", "maubert", "tournelle"] },
];

function aCouvrir(sansPassage: Zone[]): string {
  if (sansPassage.length === ZONES.length) return "tout le secteur";
  const restantes = new Set(sansPassage.map((z) => z.id));
  const morceaux: string[] = [];
  for (const g of GROUPES) {
    if (g.zones.every((z) => restantes.has(z))) {
      g.zones.forEach((z) => restantes.delete(z));
      morceaux.push(g.nom);
    }
  }
  return [...ZONES.filter((z) => restantes.has(z.id)).map((z) => z.court), ...morceaux].join(", ");
}

function TitreSection({ id, compte, children }: { id: string; compte?: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2 px-1 font-display text-[17px] font-extrabold leading-tight text-nuit">
      {children}
      {compte}
    </h2>
  );
}

function Compteur({ n, couleur = "#5F4683", fond = "#EFE9F6" }: { n: number; couleur?: string; fond?: string }) {
  return (
    <span className="rounded-[10px] px-2 py-0.5 font-sans text-[13px] font-bold" style={{ color: couleur, background: fond }}>
      {n}
    </span>
  );
}

// ── Où manger ────────────────────────────────────────────────────────────────

const minutesDe = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Minutes jusqu'à une heure de la journée (même si elle passe minuit). */
function dans(hhmm: string, minutes: number): number {
  const d = minutesDe(hhmm) - minutes;
  return d < -12 * 60 ? d + 24 * 60 : d;
}

function horaire(r: RepasDuJour): string {
  if (!r.debut) return "horaires sur la fiche";
  return r.fin ? `${heureCourte(r.debut)} – ${heureCourte(r.fin)}` : `dès ${heureCourte(r.debut)}`;
}

function LigneRepas({ r, attenue }: { r: RepasDuJour; attenue?: boolean }) {
  return (
    <li className="border-t border-sable first:border-t-0">
      <Link href={`/action/${r.id}`} className={`flex gap-3 px-3.5 py-2.5 hover:bg-creme ${attenue ? "opacity-60" : ""}`}>
        <span className="w-[62px] flex-shrink-0 pt-px font-display text-[14.5px] font-extrabold leading-snug text-nuit">
          {r.debut ? heureCourte(r.debut) : "—"}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15.5px] font-bold leading-snug text-encre">{r.nom}</span>
          <span className="text-[14px] leading-snug text-encre-douce">
            {r.lieu} · <span className="whitespace-nowrap">{horaire(r)}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Où emmener quelqu'un qui a faim : ce qui sert maintenant, puis la suite. Adresses en entier. */
function OuManger({ repas, maintenant }: { repas: RepasDuJour[]; maintenant: number | null }) {
  const minutes = maintenant ? minutesParis(maintenant) : null;
  const etat = (r: RepasDuJour) => (minutes === null ? "inconnu" : etatRepas(r, minutes));
  const enCours = repas.filter((r) => etat(r) === "encours");
  const aVenir = repas.filter((r) => etat(r) === "avenir");
  const vedette = enCours[0] ?? aVenir[0];
  const suite = [...enCours, ...aVenir].filter((r) => r !== vedette);
  const autres = repas.filter((r) => r !== vedette && !suite.includes(r));

  let etiquette: { texte: string; couleur: string } | null = null;
  if (vedette && minutes !== null) {
    if (etat(vedette) === "encours") {
      const reste = vedette.fin ? dans(vedette.fin, minutes) : null;
      etiquette = {
        texte: reste !== null && reste <= 30 ? `Ouvert · ferme dans ${Math.max(reste, 1)} min` : `Ouvert${vedette.fin ? ` · jusqu’à ${heureCourte(vedette.fin)}` : ""}`,
        couleur: "#2C5A3B",
      };
    } else if (vedette.debut) {
      const avant = dans(vedette.debut, minutes);
      etiquette = { texte: avant <= 60 ? `Ouvre dans ${avant} min` : `À venir · dès ${heureCourte(vedette.debut)}`, couleur: "#94650C" };
    }
  }

  return (
    <section aria-labelledby="titre-manger" className="flex flex-col gap-2">
      <TitreSection id="titre-manger" compte={repas.length > 0 ? <span className="ml-auto font-sans text-[14px] font-bold text-encre-douce">{repas.length} aujourd’hui</span> : undefined}>
        <Soup className="h-[19px] w-[19px] text-[#C27C12]" aria-hidden />
        Où manger
      </TitreSection>
      {vedette && etiquette && (
        <Link href={`/action/${vedette.id}`} className="flex flex-col gap-0.5 rounded-2xl border border-[#F3DDAE] bg-or-pale px-3.5 py-3 hover:border-or">
          <span className="flex items-center gap-1.5 text-[13.5px] font-bold" style={{ color: etiquette.couleur }}>
            <span className="h-2 w-2 rounded-full" style={{ background: etiquette.couleur }} aria-hidden />
            {etiquette.texte}
          </span>
          <span className="text-[16.5px] font-bold leading-snug text-encre">{vedette.nom}</span>
          <span className="text-[14.5px] leading-snug text-encre-douce">
            {vedette.lieu} · <span className="whitespace-nowrap">{horaire(vedette)}</span>
          </span>
        </Link>
      )}
      {(minutes === null ? repas : suite).length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-sable bg-papier">
          {(minutes === null ? repas : suite).map((r) => (
            <LigneRepas key={r.id} r={r} />
          ))}
        </ul>
      )}
      {repas.length === 0 && <p className="px-1 text-[14.5px] text-encre-douce">Aucun repas connu aujourd’hui dans les fiches.</p>}
      {minutes !== null && autres.length > 0 && (
        <details className="group rounded-2xl border border-sable bg-papier">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[14.5px] font-bold text-encre-douce [&::-webkit-details-marker]:hidden">
            {autres.length === 1 ? "1 autre repas" : `${autres.length} autres repas`} aujourd’hui (terminés, ou horaires sur la fiche)
            <ChevronDown className="h-[18px] w-[18px] flex-shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="border-t border-sable">
            {autres.map((r) => (
              <LigneRepas key={r.id} r={r} attenue={etat(r) === "fini"} />
            ))}
          </ul>
        </details>
      )}
      <p className="px-1 text-[14.5px] leading-snug text-encre-douce">
        {minutes !== null && repas.length > 0 && suite.length === 0 ? "Ensuite, plus de repas connu dans le secteur. " : ""}
        Pour un abri :{" "}
        <a href="tel:115" className="font-bold text-nuit underline decoration-or decoration-2 underline-offset-2">
          115
        </a>
        , gratuit, jour et nuit.
      </p>
    </section>
  );
}

// ── Ce soir ──────────────────────────────────────────────────────────────────

export interface Couverture {
  equipes: EquipeSoir[];
  couleurs: Partial<Record<ZoneId, string>>;
  sansPassage: Zone[];
}

/** « Châtelet → Forum des Halles → Saint-Eustache », sans couper un nom de zone. */
function Trajet({ zones }: { zones: ZoneId[] }) {
  return zones.map((z, i) => (
    <Fragment key={z}>
      {i > 0 && " → "}
      <span className="whitespace-nowrap">{COURT_ZONE[z]}</span>
    </Fragment>
  ));
}

function LigneEquipe({ e, moi }: { e: EquipeSoir; moi: boolean }) {
  return (
    <li className="flex gap-2">
      <span className="mt-[5px] h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
      <p className="min-w-0 text-[13.5px] leading-snug text-encre-douce">
        <strong className="text-[14.5px] font-bold text-encre">{e.nom}</strong>
        {moi && <span className="font-semibold text-or-fonce"> · vous</span>}
        <br />
        {e.depart && <span className="whitespace-nowrap">départ {heureCourte(e.depart)} · </span>}
        <Trajet zones={e.zones} />
      </p>
    </li>
  );
}

/**
 * Sans le code d'équipe : combien de personnes signalées sur le site attendent
 * une maraude. Leur lieu et leur description restent aux seules maraudes.
 */
function SignalementsReserves({ suivi }: { suivi: SuiviSignalements }) {
  const total = suivi.nouveaux + suivi.enCours;
  const etat = [
    suivi.nouveaux ? `${suivi.nouveaux} en attente` : null,
    suivi.enCours ? `${suivi.enCours} ${suivi.enCours > 1 ? "prises" : "prise"} en charge` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Link
      href="/espace-maraudes"
      className="flex items-center gap-3 rounded-2xl border border-sable bg-papier px-3 py-2.5 transition-colors hover:border-or"
    >
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#EFE9F6] text-[#5F4683]">
        <HandHelping className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-bold leading-snug text-encre">{total > 1 ? `${total} personnes à aider` : "1 personne à aider"}</span>
        <span className="block text-[13.5px] leading-snug text-encre-douce">
          {total > 1 ? "Signalées" : "Signalée"} sur le site · {etat} · détail dans l’Espace maraudes
        </span>
      </span>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-encre-pale" aria-hidden />
    </Link>
  );
}

/**
 * L'onglet « Ce soir », dans l'ordre où le maraudeur en a besoin : une urgence
 * que personne n'a prise, qui passe où, annoncer son trajet, ce qui reste à
 * suivre, où manger.
 */
export function OngletSoir({
  couverture,
  monEquipe,
  tournees,
  repas,
  maintenant,
  horsLigne,
  majLe,
  urgentes,
  suivis,
  verrouille,
  compteASuivre,
  suiviSignalements,
  marqueurs,
  onZone,
  onItineraire,
  onEtat,
  onSignalement,
  onCode,
  enCours,
}: {
  couverture: Couverture;
  monEquipe?: EquipeSoir;
  tournees: Tournee[];
  repas: RepasDuJour[];
  maintenant: number | null;
  horsLigne: boolean;
  majLe: number | null;
  urgentes: ElementSuivi[];
  suivis: ElementSuivi[];
  verrouille: boolean;
  compteASuivre: number;
  suiviSignalements?: SuiviSignalements;
  marqueurs: Partial<Record<ZoneId, string>>;
  onZone: (z: ZoneId) => void;
  onItineraire: () => void;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onSignalement: (s: SignalementEquipes, action: "prendre" | "resoudre") => void;
  onCode: () => void;
  enCours: string | null;
}) {
  const { equipes, sansPassage } = couverture;
  const couvertes = ZONES.length - sansPassage.length;
  // Sans le code : les signalements de personnes ne comptent que par leur nombre.
  const reserves = !verrouille && suiviSignalements ? suiviSignalements.nouveaux + suiviSignalements.enCours : 0;
  const nbASuivre = verrouille ? compteASuivre : suivis.length + reserves;
  const titre = equipes.length
    ? `${pluriel(equipes.length, "équipe")} · ${couvertes} zone${couvertes > 1 ? "s" : ""} sur ${ZONES.length}`
    : "Aucun itinéraire annoncé";

  return (
    <div className="mx-auto grid max-w-[760px] grid-cols-[minmax(0,1fr)] gap-4 lg:max-w-[1120px] lg:grid-cols-2 lg:items-start lg:gap-6">
      {urgentes.length > 0 && (
        <section aria-label="Urgences" className="lg:col-span-2">
          <ListeASuivre elements={urgentes} maintenant={maintenant} onEtat={onEtat} onSignalement={onSignalement} enCours={enCours} />
        </section>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-3 px-1">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] text-encre-douce">{maintenant ? jourEtHeure(maintenant) : "Ce soir"}</p>
            <h2 className="font-display text-[20px] font-extrabold leading-tight text-nuit">{titre}</h2>
          </div>
          {horsLigne ? (
            <span className="mt-0.5 flex flex-shrink-0 items-center gap-1.5 rounded-full bg-creme-fonce px-2.5 py-1 text-[13px] font-bold text-encre">
              <WifiOff className="h-3.5 w-3.5" aria-hidden />
              Hors ligne{majLe ? ` · ${heureParis(majLe)}` : ""}
            </span>
          ) : (
            <span className="mt-1 flex flex-shrink-0 items-center gap-1.5 text-[13px] font-semibold text-encre-douce">
              <span className="h-2 w-2 rounded-full bg-[#3FAE6A]" aria-hidden />À jour
            </span>
          )}
        </div>

        <section aria-labelledby="titre-qui" className="rounded-[18px] border border-sable bg-papier p-2.5 lg:p-4">
          <h2 id="titre-qui" className="sr-only">
            Qui passe où ce soir
          </h2>
          <div className="flex gap-3 lg:gap-4">
            <div className="w-[132px] flex-shrink-0 overflow-hidden rounded-[10px] lg:w-[min(300px,50%)]">
              <CarteZones
                etiquettes="grand"
                couleurs={couverture.couleurs}
                itineraires={equipes}
                marqueurs={verrouille ? {} : marqueurs}
                onZone={onZone}
                titre="Schéma des zones : touchez une zone pour voir qui y passe"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              {equipes.length > 0 ? (
                <ul className="flex flex-col gap-2.5">
                  {equipes.map((e) => (
                    <LigneEquipe key={e.nom} e={e} moi={e === monEquipe} />
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] leading-snug text-encre-douce">Personne n’a encore annoncé son itinéraire ce soir.</p>
              )}
              <p className="text-[13.5px] leading-snug text-encre-douce">
                {sansPassage.length ? (
                  <>
                    <strong className="text-encre">À couvrir :</strong> {aCouvrir(sansPassage)}
                  </>
                ) : (
                  <strong className="text-sauge-fonce">Toutes les zones ont une équipe.</strong>
                )}
              </p>
            </div>
          </div>
          {tournees.length > 0 && (
            <div className="mt-2.5 border-t border-sable pt-2">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-encre-douce">Prévues d’après les fiches</p>
              <ul>
                {tournees.map((t) => (
                  <li key={t.id}>
                    <Link href={`/action/${t.id}`} className="flex gap-2.5 py-1.5 text-[14px] leading-snug hover:text-nuit">
                      <span className="w-[48px] flex-shrink-0 font-display font-extrabold text-nuit">{t.heure}</span>
                      <span className="min-w-0 text-encre">
                        <strong className="font-bold">{t.association}</strong> · {t.lieu}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-encre-pale">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
            Touchez une zone pour voir qui y passe.
          </p>
        </section>

        <button
          type="button"
          onClick={onItineraire}
          className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-or font-display text-[16.5px] font-extrabold text-nuit transition-colors hover:bg-or-vif"
        >
          <Route className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          {monEquipe ? "Modifier mon itinéraire" : "Annoncer mon itinéraire"}
        </button>
        <p className="-mt-1 px-1 text-[13px] text-encre-pale">Un plan, pas une position : personne n’est suivi.</p>
      </div>

      <div className="flex flex-col gap-5">
        <section aria-labelledby="titre-suivre" className="flex flex-col gap-2">
          <TitreSection id="titre-suivre" compte={nbASuivre > 0 ? <Compteur n={nbASuivre} /> : undefined}>
            À suivre
          </TitreSection>
          {verrouille ? (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-sable bg-papier p-3.5">
              <p className="flex gap-2.5 text-[14.5px] leading-snug text-encre-douce">
                <Lock className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-nuit" aria-hidden />
                <span>
                  {compteASuivre > 0 ? (
                    <strong className="text-encre">{pluriel(compteASuivre, "chose")} à suivre ce soir. </strong>
                  ) : (
                    "Rien à suivre pour l’instant. "
                  )}
                  Le détail et les lieux précis sont réservés aux équipes de maraude.
                </span>
              </p>
              <button
                type="button"
                onClick={onCode}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-nuit bg-papier font-display text-[15px] font-bold text-nuit hover:bg-creme"
              >
                <KeyRound className="h-[18px] w-[18px]" aria-hidden />
                J’ai un code d’équipe
              </button>
              <Link href="/signaler" className="text-center text-[14.5px] font-bold text-coeur hover:underline">
                Une personne a besoin d’aide ? Signalez-la
              </Link>
            </div>
          ) : nbASuivre ? (
            <>
              {suivis.length > 0 && (
                <ListeASuivre elements={suivis} maintenant={maintenant} onEtat={onEtat} onSignalement={onSignalement} enCours={enCours} />
              )}
              {reserves > 0 && suiviSignalements && <SignalementsReserves suivi={suiviSignalements} />}
            </>
          ) : (
            <p className="rounded-2xl border border-sable bg-papier px-3.5 py-3 text-[14.5px] leading-snug text-encre-douce">
              Rien à suivre pour l’instant. Les besoins, dons et signalements restent ici jusqu’à « Réglé ».
            </p>
          )}
        </section>

        <OuManger repas={repas} maintenant={maintenant} />

        <Link
          href="/echanges/coordination/contacts"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-sable-fonce bg-papier text-[15px] font-bold text-encre hover:border-or"
        >
          <Users className="h-[18px] w-[18px]" aria-hidden />
          Contacts des maraudes et associations
        </Link>
      </div>
    </div>
  );
}

// ── Les feuilles ─────────────────────────────────────────────────────────────

export interface Identite {
  auteur: string;
  organisation?: string;
}

const CHAMP =
  "block h-[52px] w-full rounded-2xl border border-sable-fonce bg-creme px-4 text-[16.5px] text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";
const CHAMP_NUIT =
  "block h-[52px] w-full rounded-2xl border border-[#3A4A75] bg-[#1C2A4D] px-4 text-[16.5px] text-white placeholder:text-nuit-doux focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";

function ChampsIdentite({ identite, onIdentite, nuit = false }: { identite: Identite; onIdentite: (i: Identite) => void; nuit?: boolean }) {
  const champ = nuit ? CHAMP_NUIT : CHAMP;
  return (
    <div className="flex flex-col gap-2">
      <input
        value={identite.auteur}
        onChange={(e) => onIdentite({ ...identite, auteur: e.target.value })}
        placeholder="Votre prénom"
        autoComplete="given-name"
        maxLength={40}
        className={champ}
        aria-label="Votre prénom"
      />
      <input
        value={identite.organisation ?? ""}
        onChange={(e) => onIdentite({ ...identite, organisation: e.target.value })}
        placeholder="Votre maraude ou structure"
        maxLength={60}
        className={champ}
        aria-label="Votre maraude ou structure"
      />
    </div>
  );
}

function Erreur({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-[14.5px] font-semibold text-coeur-fonce">
      {children}
    </p>
  );
}

const APPELS = [
  { numero: "15", libelle: "Samu" },
  { numero: "112", libelle: "Urgences" },
  { numero: "17", libelle: "Police" },
];

export function Appels() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {APPELS.map((a) => (
        <a key={a.numero} href={`tel:${a.numero}`} className="flex h-14 flex-col items-center justify-center rounded-xl bg-coeur text-white transition-colors hover:bg-coeur-fonce">
          <span className="flex items-center gap-1.5 font-display text-[20px] font-extrabold leading-none">
            <Phone className="h-4 w-4" aria-hidden />
            {a.numero}
          </span>
          <span className="mt-0.5 text-[12.5px] font-semibold text-white/85">{a.libelle}</span>
        </a>
      ))}
    </div>
  );
}

const BESOINS = ["Duvet ou couverture", "Repas", "Boisson chaude", "Vêtements chauds", "Hygiène", "Soins", "Écoute", "Mise à l’abri", "Des bras"];

/** « Il manque quelque chose » : où, quoi, et le danger éventuel (les secours d'abord). */
export function FeuilleBesoin({
  besoinIdentite,
  zoneInitiale,
  onFermer,
  onEnvoyer,
}: {
  /** Vrai : le prénom est demandé dans la feuille. */
  besoinIdentite: boolean;
  zoneInitiale?: ZoneId;
  onFermer: () => void;
  onEnvoyer: (corps: { type: "besoin" | "urgence"; lieu: string; texte: string; zones?: ZoneId[] }, identite?: Identite) => Promise<string | null>;
}) {
  const [lieu, setLieu] = useState("");
  const [zone, setZone] = useState<ZoneId | "">(zoneInitiale ?? "");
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
    const e = await onEnvoyer(
      { type: danger ? "urgence" : "besoin", lieu: lieu.trim(), texte, zones: zone ? [zone] : undefined },
      besoinIdentite ? identite : undefined
    );
    setEnvoi(false);
    if (e) setErreur(e);
  };

  return (
    <Feuille
      titre="Il manque quelque chose"
      sousTitre="Les équipes proches répondent « Je m’en occupe »."
      onFermer={onFermer}
      pied={
        <>
          <Erreur>{erreur}</Erreur>
          <button
            type="button"
            onClick={envoyer}
            disabled={envoi}
            className={`flex h-14 items-center justify-center gap-2 rounded-2xl font-display text-[17px] font-extrabold text-white transition-colors disabled:opacity-60 ${
              danger ? "bg-coeur hover:bg-coeur-fonce" : "bg-[#5F4683] hover:bg-[#4E3970]"
            }`}
          >
            <HandHelping className="h-[22px] w-[22px]" aria-hidden />
            {danger ? "Prévenir les équipes de l’urgence" : "Prévenir les équipes"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-bold text-encre">Où ?</span>
          <input value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Ex. devant Saint-Merri, rue de la Verrerie" maxLength={100} className={CHAMP} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-bold text-encre">
            Zone <span className="font-semibold text-encre-pale">(pour la carte, facultatif)</span>
          </span>
          <select value={zone} onChange={(e) => setZone(e.target.value as ZoneId | "")} className={`${CHAMP} appearance-auto`}>
            <option value="">Choisir une zone</option>
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nom}
              </option>
            ))}
          </select>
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
            danger ? "border-coeur bg-coeur-pale" : "border-sable-fonce bg-papier"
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
            <Appels />
          </div>
        )}
        {besoinIdentite && (
          <div className="flex flex-col gap-2 rounded-2xl border border-or-clair bg-or-pale p-3">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-or-fonce">Une seule fois : qui écrit ?</p>
            <ChampsIdentite identite={identite} onIdentite={setIdentite} />
          </div>
        )}
        <p className="text-[13.5px] text-encre-douce">Ni nom, ni photo, ni détail de santé de la personne.</p>
      </div>
    </Feuille>
  );
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Les heures de départ proposées : les trois prochaines demi-heures, puis la soirée. */
function heuresDeDepart(maintenant: number | null): string[] {
  const m = maintenant ? minutesParis(maintenant) : 18 * 60;
  const debut = Math.ceil((m + 1) / 30) * 30;
  const heures: number[] = [];
  for (let t = debut; t < debut + 90 && t <= 23 * 60 + 30; t += 30) heures.push(t);
  for (let t = Math.max(debut + 90, 18 * 60); t <= 23 * 60; t += 30) heures.push(t);
  return heures.map(hhmm);
}

/**
 * « Je pars en maraude » : l'équipe (retenue d'une fois sur l'autre), l'heure
 * de départ, et les zones touchées dans l'ordre, sur un schéma sombre qui
 * montre ce que les autres équipes couvrent déjà.
 */
export function FeuilleItineraire({
  identite: identiteConnue,
  autres,
  zonesInitiales = [],
  departInitial,
  maintenant,
  onFermer,
  onEnvoyer,
}: {
  /** L'équipe déjà connue sur ce téléphone (sinon, demandée ici). */
  identite: Identite | null;
  autres: EquipeSoir[];
  zonesInitiales?: ZoneId[];
  departInitial?: string;
  maintenant: number | null;
  onFermer: () => void;
  onEnvoyer: (corps: { type: "trajet"; zones: ZoneId[]; depart?: string; texte: string }, identite?: Identite) => Promise<string | null>;
}) {
  const [identite, setIdentite] = useState<Identite>(identiteConnue ?? { auteur: "" });
  const [edition, setEdition] = useState(!identiteConnue);
  const [depart, setDepart] = useState<string>(departInitial ?? "maintenant");
  const [zones, setZones] = useState<ZoneId[]>(zonesInitiales);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const heures = heuresDeDepart(maintenant);
  if (departInitial && !heures.includes(departInitial)) heures.unshift(departInitial);
  const couvert: Partial<Record<ZoneId, string>> = {};
  for (const e of autres) for (const z of e.zones) couvert[z] = e.couleur;

  const basculer = (z: ZoneId) => setZones((l) => (l.includes(z) ? l.filter((x) => x !== z) : [...l, z]));
  const heureDepart = depart === "maintenant" ? (maintenant ? hhmm(minutesParis(maintenant)) : undefined) : depart;
  const trajet = zones.map((z) => COURT_ZONE[z]).join(" → ");

  const envoyer = async () => {
    setErreur(null);
    if (identite.auteur.trim().length < 2) {
      setEdition(true);
      return setErreur("Indiquez votre prénom.");
    }
    if (!zones.length) return setErreur("Touchez au moins une zone sur le schéma.");
    setEnvoi(true);
    const texte = [heureDepart ? `Départ ${heureCourte(heureDepart)}` : null, trajet].filter(Boolean).join(" · ");
    const changee =
      !identiteConnue || identiteConnue.auteur !== identite.auteur.trim() || (identiteConnue.organisation ?? "") !== (identite.organisation ?? "").trim();
    const e = await onEnvoyer({ type: "trajet", zones, depart: heureDepart, texte }, changee ? identite : undefined);
    setEnvoi(false);
    if (e) setErreur(e);
  };

  const chip = (valeur: string, libelle: string) => {
    const actif = depart === valeur;
    return (
      <button
        key={valeur}
        type="button"
        aria-pressed={actif}
        onClick={() => setDepart(valeur)}
        className={`h-11 flex-shrink-0 rounded-full border-[1.5px] px-[15px] text-[15px] font-bold transition-colors ${
          actif ? "border-or bg-or text-nuit" : "border-[#3A4A75] text-nuit-lien hover:border-nuit-doux"
        }`}
      >
        {libelle}
      </button>
    );
  };

  const etiquette = "text-[13px] font-bold uppercase tracking-[0.08em] text-nuit-doux";

  return (
    <Feuille
      nuit
      titre="Je pars en maraude"
      onFermer={onFermer}
      pied={
        <>
          <Erreur>{erreur && <span className="text-[#FF9EA3]">{erreur}</span>}</Erreur>
          <button
            type="button"
            onClick={envoyer}
            disabled={envoi}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-or font-display text-[17px] font-extrabold text-nuit transition-colors hover:bg-or-vif disabled:opacity-60"
          >
            <Route className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            {depart === "maintenant" ? "Partir et prévenir les équipes" : "Annoncer aux équipes"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-2">
          <p className={etiquette}>Votre équipe</p>
          {edition ? (
            <ChampsIdentite identite={identite} onIdentite={setIdentite} nuit />
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-[#1C2A4D] px-3.5 py-3">
              <span className="h-3 w-3 flex-shrink-0 rounded-full bg-or" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[16.5px] font-bold leading-tight text-white">{identite.organisation || identite.auteur}</p>
                {identite.organisation && <p className="mt-0.5 text-[14.5px] text-nuit-texte">{identite.auteur}</p>}
              </div>
              <button type="button" onClick={() => setEdition(true)} className="h-11 px-1 text-[15px] font-bold text-or hover:text-or-vif">
                Modifier
              </button>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <p className={etiquette}>Départ</p>
          <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4">
            {chip("maintenant", "Maintenant")}
            {heures.map((h) => chip(h, heureCourte(h)))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-baseline gap-2">
            <p className={`${etiquette} flex-1`}>Où passez-vous ?</p>
            {zones.length > 0 ? (
              <button type="button" onClick={() => setZones([])} className="text-[14.5px] font-bold text-or hover:text-or-vif">
                Effacer
              </button>
            ) : (
              <span className="text-[14px] text-nuit-doux">Touchez dans l’ordre</span>
            )}
          </div>
          <div className="mx-auto w-full max-w-[400px]">
            <CarteZones theme="nuit" selection couleurs={couvert} numeros={zones} onZone={basculer} titre="Schéma des zones : touchez les zones de votre trajet, dans l’ordre" />
          </div>
          <p className="text-[14.5px] leading-snug text-nuit-texte">
            <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#2B5A86] align-[1px]" aria-hidden />
            {autres.length
              ? `Déjà couvert : ${autres.map((e) => `${e.nom}${e.depart ? ` (${heureCourte(e.depart)})` : ""}`).join(", ")}`
              : "Aucune autre équipe n’a encore annoncé son trajet."}
          </p>
          {trajet && <p className="rounded-xl bg-[#1C2A4D] px-3.5 py-2.5 text-[15.5px] font-semibold leading-snug text-white">{trajet}</p>}
        </section>
        <p className="text-[13.5px] leading-snug text-nuit-doux">Personne n’est suivi : seul ce trajet est montré, jusqu’à la fin de la soirée.</p>
      </div>
    </Feuille>
  );
}

/** Une zone touchée sur la carte : qui y passe, ce qui y est à suivre, et y aller. */
export function FeuilleZone({
  zone,
  couverture,
  elements,
  verrouille,
  maintenant,
  enCours,
  onZone,
  onFermer,
  onPasser,
  onBesoin,
  onCode,
  onEtat,
  onSignalement,
}: {
  zone: ZoneId;
  couverture: Couverture;
  /** Ce qui est à suivre dans cette zone. */
  elements: ElementSuivi[];
  verrouille: boolean;
  maintenant: number | null;
  enCours: string | null;
  onZone: (z: ZoneId) => void;
  onFermer: () => void;
  onPasser: () => void;
  onBesoin: () => void;
  onCode: () => void;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onSignalement: (s: SignalementEquipes, action: "prendre" | "resoudre") => void;
}) {
  const passages = couverture.equipes.filter((e) => e.zones.includes(zone));
  const etiquette = "text-[12.5px] font-bold uppercase tracking-[0.08em] text-or-fonce";
  return (
    <Feuille
      titre={NOM_ZONE[zone]}
      onFermer={onFermer}
      pied={
        verrouille ? (
          <>
            <Link
              href="/signaler"
              className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-nuit font-display text-[16px] font-extrabold text-white hover:bg-nuit-claire"
            >
              <HandHelping className="h-5 w-5" aria-hidden />
              Une personne a besoin d’aide ici
            </Link>
            <button type="button" onClick={onCode} className="h-10 text-[15px] font-bold text-nuit underline decoration-or decoration-2 underline-offset-4">
              Équipe de maraude ? Entrez votre code
            </button>
          </>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onPasser}
              className="flex h-[52px] flex-[1.3] items-center justify-center gap-2 rounded-2xl bg-or font-display text-[16px] font-extrabold text-nuit hover:bg-or-vif"
            >
              <Route className="h-5 w-5" strokeWidth={2.2} aria-hidden />
              J’y passe ce soir
            </button>
            <button
              type="button"
              onClick={onBesoin}
              className="flex h-[52px] flex-1 items-center justify-center rounded-2xl border-[1.5px] border-nuit bg-papier px-2 text-center font-display text-[14.5px] font-bold leading-tight text-nuit hover:bg-creme"
            >
              Il manque quelque chose ici
            </button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-2xl border border-sable">
          <CarteZones couleurs={couverture.couleurs} zoneActive={zone} onZone={onZone} titre="Schéma des zones : touchez une autre zone" />
        </div>
        <section className="flex flex-col gap-1.5">
          <p className={etiquette}>Passages ce soir</p>
          {passages.length ? (
            <ul className="flex flex-col gap-1">
              {passages.map((e) => (
                <li key={e.nom} className="flex items-baseline gap-2 text-[15px] leading-snug text-encre">
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
                  <span>
                    <strong className="font-bold">{e.nom}</strong>
                    {e.depart && ` · départ ${heureCourte(e.depart)}`} · étape {e.zones.indexOf(zone) + 1} sur {e.zones.length}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-encre-douce">Personne n’a annoncé de passage ici ce soir.</p>
          )}
        </section>
        {!verrouille && (
          <section className="flex flex-col gap-1.5">
            <p className={etiquette}>À suivre ici</p>
            {elements.length ? (
              <ListeASuivre elements={elements} maintenant={maintenant} onEtat={onEtat} onSignalement={onSignalement} enCours={enCours} />
            ) : (
              <p className="text-[15px] text-encre-douce">Rien de signalé dans cette zone.</p>
            )}
          </section>
        )}
      </div>
    </Feuille>
  );
}

/** Le code partagé entre les équipes de maraude (le même que pour l'Espace maraudes). */
export function FormulaireCode({ onValide, message }: { onValide: (code: string, donnees: DonneesCoordination) => void; message?: string | null }) {
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(message ?? null);
  const [envoi, setEnvoi] = useState(false);

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = saisie.trim();
    if (!code) return setErreur("Entrez le code d’équipe.");
    setEnvoi(true);
    setErreur(null);
    const r = await requete<DonneesCoordination>("/api/canaux/coordination", { jeton: code });
    setEnvoi(false);
    if (!r.ok || !r.donnees) return setErreur(r.erreur ?? "Vérification impossible. Réessayez.");
    if (r.donnees.verrouille || r.donnees.codeInvalide) return setErreur("Ce n’est pas le bon code. Demandez-le à votre responsable ou à Cœur de Paris.");
    onValide(code, r.donnees);
  };

  return (
    <form onSubmit={valider} className="flex flex-col gap-2.5">
      <label>
        <span className="sr-only">Code d’équipe</span>
        <input
          type="password"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          autoComplete="current-password"
          placeholder="Code d’équipe"
          className={CHAMP}
        />
      </label>
      <Erreur>{erreur}</Erreur>
      <button
        type="submit"
        disabled={envoi}
        className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-nuit font-display text-[16px] font-extrabold text-white transition-colors hover:bg-nuit-claire disabled:opacity-60"
      >
        <KeyRound className="h-5 w-5" aria-hidden />
        {envoi ? "Vérification…" : "Entrer"}
      </button>
    </form>
  );
}

export function FeuilleCode({ onFermer, onValide, message }: { onFermer: () => void; onValide: (code: string, donnees: DonneesCoordination) => void; message?: string | null }) {
  return (
    <Feuille
      titre="Code d’équipe"
      sousTitre="Le fil, les lieux précis et les gestes des équipes sont réservés aux maraudes. Le code est le même que pour l’Espace maraudes ; il reste sur ce téléphone."
      onFermer={onFermer}
    >
      <div className="flex flex-col gap-3.5">
        <FormulaireCode onValide={onValide} message={message} />
        <p className="text-center text-[14.5px] text-encre-douce">
          Vous avez croisé quelqu’un qui a besoin d’aide ?{" "}
          <Link href="/signaler" className="font-bold text-coeur hover:underline">
            Signalez-le ici
          </Link>
        </p>
      </div>
    </Feuille>
  );
}

/** « Je m'en occupe » sans prénom connu : on le demande, une seule fois. */
export function FeuilleQui({ onFermer, onValider }: { onFermer: () => void; onValider: (i: Identite) => void }) {
  const [identite, setIdentite] = useState<Identite>({ auteur: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <Feuille titre="Qui s’en occupe ?" sousTitre="Une seule fois : les équipes sauront qui y va." onFermer={onFermer}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (identite.auteur.trim().length < 2) return setErreur("Indiquez votre prénom.");
          onValider({ auteur: identite.auteur.trim(), organisation: identite.organisation?.trim() || undefined });
        }}
      >
        <ChampsIdentite identite={identite} onIdentite={setIdentite} />
        <Erreur>{erreur}</Erreur>
        <button type="submit" className="flex h-[52px] items-center justify-center rounded-2xl bg-nuit font-display text-[16px] font-extrabold text-white hover:bg-nuit-claire">
          Valider
        </button>
      </form>
    </Feuille>
  );
}
