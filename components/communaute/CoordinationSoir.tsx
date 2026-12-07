"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, HandHelping, KeyRound, Lock, MapPin, Maximize2, Minus, Navigation, Phone, Plus, Route, Soup, TriangleAlert, Users, WifiOff, X } from "lucide-react";
import { type ElementSuivi, ListeASuivre } from "@/components/communaute/Coordination";
import Feuille from "@/components/ui/Feuille";
import { etatRepas, type EquipeSoir, heureCourte, minutesParis, type PassageLieu, passagesLieu, type Periode } from "@/data/coordination";
import { LIEU, LIEUX_CLES, type LieuCle } from "@/data/lieux";
import { lienItineraire } from "@/lib/contact";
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

/** Une étape d'itinéraire : un lieu clé, ou une zone traversée sans lieu précis. */
export type Etape = { sorte: "lieu"; id: string } | { sorte: "zone"; id: ZoneId };

/** Les étapes d'une équipe, dans l'ordre : ses lieux clés zone par zone, sinon la zone elle-même. */
export function etapesEquipe(e: { zones: ZoneId[]; lieux: string[] }): Etape[] {
  const etapes: Etape[] = [];
  for (const z of e.zones) {
    const ici = e.lieux.filter((l) => LIEU[l]?.zone === z);
    if (ici.length) for (const l of ici) etapes.push({ sorte: "lieu", id: l });
    else etapes.push({ sorte: "zone", id: z });
  }
  return etapes;
}

const pointEtape = (e: Etape) => (e.sorte === "lieu" ? { x: LIEU[e.id].x, y: LIEU[e.id].y } : { x: CENTRE[e.id].x, y: CENTRE[e.id].y + 13 });
const nomEtape = (e: Etape) => (e.sorte === "lieu" ? LIEU[e.id].court : COURT_ZONE[e.id]);

/**
 * Le schéma du secteur : les zones (teintées par l'équipe qui y passe), les
 * lieux clés (pleins si une équipe y passe, en pointillé rouge sinon) et le
 * trajet de chaque équipe. Sert en petit (Ce soir), en grand (carte agrandie,
 * avec `viewBox` et `echelle` pour garder des pastilles lisibles au zoom) et
 * pour annoncer un itinéraire (`etapes`).
 */
export function CarteZones({
  theme = "clair",
  couleurs = {},
  etapes,
  marqueurs = {},
  itineraires = [],
  lieux,
  zoneActive,
  lieuActif,
  etiquettes = "toujours",
  nomsZones = true,
  selection = false,
  onZone,
  onLieu,
  viewBox,
  remplir = false,
  echelle = 1,
  titre = "Schéma des zones du secteur",
  className = "",
}: {
  theme?: "clair" | "nuit";
  /** Les zones couvertes, à la couleur de l'équipe (sur la nuit : « déjà couvert »). */
  couleurs?: Partial<Record<ZoneId, string>>;
  /** Un itinéraire en cours d'annonce : les étapes dans l'ordre, numérotées. */
  etapes?: Etape[];
  /** Une pastille dans la zone : quelque chose à suivre. */
  marqueurs?: Partial<Record<ZoneId, string>>;
  itineraires?: { couleur: string; zones: ZoneId[]; lieux: string[] }[];
  /** Les lieux clés et qui y passe ce soir. */
  lieux?: Record<string, PassageLieu[]>;
  zoneActive?: ZoneId;
  lieuActif?: string;
  etiquettes?: Etiquettes;
  nomsZones?: boolean;
  /** Les zones se cochent (annonce d'un itinéraire). */
  selection?: boolean;
  onZone?: (z: ZoneId) => void;
  onLieu?: (id: string) => void;
  viewBox?: string;
  /** Remplit son cadre (carte agrandie) au lieu de prendre la hauteur du schéma. */
  remplir?: boolean;
  /** < 1 quand on zoome : pastilles et noms gardent leur taille à l'écran. */
  echelle?: number;
  titre?: string;
  className?: string;
}) {
  const nuit = theme === "nuit";
  const k = echelle;
  const classeNoms = etiquettes === "grand" ? "hidden lg:inline" : undefined;
  const classeMini = etiquettes === "grand" ? "lg:hidden" : undefined;
  const avecNoms = etiquettes !== "jamais";
  const avecMini = etiquettes !== "toujours";
  const numeroZone: Partial<Record<ZoneId, number>> = {};
  const numeroLieu: Record<string, number> = {};
  const zonesDesLieux = new Set<ZoneId>();
  etapes?.forEach((e, i) => {
    if (e.sorte === "zone") numeroZone[e.id] = i + 1;
    else {
      numeroLieu[e.id] = i + 1;
      zonesDesLieux.add(LIEU[e.id].zone);
    }
  });

  const fond = (z: ZoneId) => {
    if (numeroZone[z]) return "#EEBA4A";
    if (zonesDesLieux.has(z)) return nuit ? "#5B4A22" : "#FBE9C2";
    const c = couleurs[z];
    if (nuit) return c ? "#2B5A86" : "#22305A";
    return c ? teinte(c, lieux ? 0.26 : 0.36) : "#F4EADA";
  };
  const encre = (z: ZoneId) => {
    if (numeroZone[z]) return "#15203B";
    if (nuit) return couleurs[z] ? "#E4E8F1" : "#9AA6C2";
    if (lieux) return "#A89A8F";
    return couleurs[z] || zoneActive === z ? "#15203B" : "#7A6C64";
  };
  const activer = (f: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      f();
    }
  };
  const r = 7 * k;

  return (
    <svg
      viewBox={viewBox ?? `0 0 ${L} ${H}`}
      className={`block w-full ${remplir ? "h-full" : "h-auto"} ${className}`}
      role={onZone || onLieu ? "group" : "img"}
      aria-label={titre}
    >
      <rect x={-L} y={-H} width={L * 3} height={H * 3} fill={nuit ? "#0B1428" : "#FFFFFF"} />
      <path d={SEINE} fill={nuit ? "#16294A" : "#D3E2EE"} />
      {ZONES.map((z) => (
        <path
          key={z.id}
          d={z.d}
          fill={fond(z.id)}
          stroke={nuit ? "#0B1428" : "#FFFFFF"}
          strokeWidth={3.5 * Math.max(k, 0.5)}
          strokeLinejoin="round"
          role={onZone ? "button" : undefined}
          tabIndex={onZone ? 0 : undefined}
          aria-label={onZone ? `${z.nom}${numeroZone[z.id] ? `, étape ${numeroZone[z.id]}` : ""}` : undefined}
          aria-pressed={onZone && selection ? !!numeroZone[z.id] : undefined}
          onClick={onZone ? () => onZone(z.id) : undefined}
          onKeyDown={onZone ? activer(() => onZone(z.id)) : undefined}
          className={onZone ? "cursor-pointer outline-none transition-[fill] focus-visible:stroke-or" : undefined}
        />
      ))}
      {zoneActive && (
        <path d={CENTRE[zoneActive].d} fill="none" stroke={nuit ? "#EEBA4A" : "#15203B"} strokeWidth={5 * Math.max(k, 0.5)} strokeLinejoin="round" pointerEvents="none" />
      )}
      {avecNoms && (
        <g className={classeNoms} pointerEvents="none">
          {!nuit &&
            AXES.map((a) => <polyline key={a.nom} points={a.points} fill="none" stroke="#FFFFFF" strokeWidth={4 * Math.max(k, 0.5)} strokeLinejoin="round" opacity="0.7" />)}
          {itineraires.map((it, i) => {
            const pts = etapesEquipe(it).map(pointEtape);
            return pts.length > 1 ? (
              <polyline
                key={i}
                points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke={it.couleur}
                strokeWidth={3 * k}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${1 * k} ${7 * k}`}
              />
            ) : null;
          })}
          {nomsZones &&
            // Avec les lieux clés, seules les zones sans lieu gardent leur nom (pas de chevauchement).
            ZONES.filter((z) => !lieux || !LIEUX_CLES.some((l) => l.zone === z.id)).map((z) => (
              <text
                key={z.id}
                x={z.x}
                y={numeroZone[z.id] ? z.y + 17 * k : z.y + 5 * k}
                textAnchor="middle"
                fontFamily="var(--font-source), sans-serif"
                fontSize={(lieux && !numeroZone[z.id] ? 12 : 15) * k}
                fontWeight={zoneActive === z.id ? 800 : 700}
                fill={encre(z.id)}
                stroke={nuit ? "none" : "#FFFFFF"}
                strokeWidth={3 * k}
                strokeOpacity="0.6"
                paintOrder="stroke"
              >
                {z.court}
              </text>
            ))}
          {ZONES.map((z) =>
            marqueurs[z.id] && !numeroZone[z.id] ? (
              <circle key={z.id} cx={z.x + (lieux ? 22 * k : 0)} cy={z.y - 15 * k} r={7 * k} fill={marqueurs[z.id]} stroke="#FFFFFF" strokeWidth={2.5 * k} />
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
      {(lieux || etapes) &&
        LIEUX_CLES.map((l) => {
          const passages = lieux?.[l.id] ?? [];
          const n = numeroLieu[l.id];
          const choisi = n !== undefined;
          const ombre = passages.length > 0 && passages.every((p) => !p.precis);
          const c1 = passages[0]?.equipe.couleur;
          const c2 = passages.find((p) => p.equipe.couleur !== c1)?.equipe.couleur;
          const contour = nuit ? "#0B1428" : "#FFFFFF";
          const nom = avecNoms && (
            <text
              x={l.x}
              y={l.dessous ? l.y + r + 10.5 * k : l.y - r - 4 * k}
              textAnchor="middle"
              fontFamily="var(--font-source), sans-serif"
              fontSize={10.5 * k}
              fontWeight="700"
              fill={nuit ? (choisi ? "#EEBA4A" : "#E4E8F1") : passages.length || choisi ? "#15203B" : "#6D5F58"}
              stroke={nuit ? "#0B1428" : "#FFFFFF"}
              strokeWidth={3 * k}
              paintOrder="stroke"
              pointerEvents="none"
              className={classeNoms}
            >
              {l.court}
            </text>
          );
          return (
            <g
              key={l.id}
              role={onLieu ? "button" : undefined}
              tabIndex={onLieu ? 0 : undefined}
              aria-label={onLieu ? `${l.nom}${choisi ? `, étape ${n}` : ""}${passages.length ? "" : ", personne ce soir"}` : undefined}
              aria-pressed={onLieu && selection ? choisi : undefined}
              onClick={onLieu ? () => onLieu(l.id) : undefined}
              onKeyDown={onLieu ? activer(() => onLieu(l.id)) : undefined}
              className={onLieu ? "cursor-pointer outline-none" : undefined}
            >
              {onLieu && <circle cx={l.x} cy={l.y} r={Math.max(15 * k, r + 4)} fill="transparent" />}
              {lieuActif === l.id && <circle cx={l.x} cy={l.y} r={r + 5 * k} fill="none" stroke={nuit ? "#EEBA4A" : "#15203B"} strokeWidth={2.5 * k} />}
              {choisi ? (
                <>
                  <circle cx={l.x} cy={l.y} r={r + 2 * k} fill="#EEBA4A" stroke={contour} strokeWidth={2 * k} />
                  <text x={l.x} y={l.y + 3.8 * k} textAnchor="middle" fontFamily="var(--font-jakarta), sans-serif" fontSize={11 * k} fontWeight="800" fill="#15203B" pointerEvents="none">
                    {n}
                  </text>
                </>
              ) : passages.length ? (
                <g opacity={ombre ? 0.6 : 1}>
                  {c2 ? (
                    <>
                      <path d={`M${l.x} ${l.y - r}A${r} ${r} 0 0 0 ${l.x} ${l.y + r}Z`} fill={c1} />
                      <path d={`M${l.x} ${l.y - r}A${r} ${r} 0 0 1 ${l.x} ${l.y + r}Z`} fill={c2} />
                      <circle cx={l.x} cy={l.y} r={r} fill="none" stroke={contour} strokeWidth={2 * k} />
                    </>
                  ) : (
                    <circle cx={l.x} cy={l.y} r={r} fill={nuit ? "#5D86B0" : c1} stroke={contour} strokeWidth={2 * k} />
                  )}
                </g>
              ) : (
                <circle cx={l.x} cy={l.y} r={r} fill={nuit ? "#0B1428" : "#FFFFFF"} stroke={nuit ? "#FF9EA3" : "#C9242C"} strokeWidth={2.4 * k} strokeDasharray={`${3 * k} ${2 * k}`} />
              )}
              {nom}
            </g>
          );
        })}
      {etapes?.map((e, i) =>
        e.sorte === "zone" ? (
          <g key={`z-${e.id}`} pointerEvents="none">
            <circle cx={CENTRE[e.id].x} cy={CENTRE[e.id].y - 12} r="14" fill="#15203B" />
            <text x={CENTRE[e.id].x} y={CENTRE[e.id].y - 6} textAnchor="middle" fontFamily="var(--font-jakarta), sans-serif" fontSize="16" fontWeight="800" fill="#EEBA4A">
              {i + 1}
            </text>
          </g>
        ) : null
      )}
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

const pluriel = (n: number, mot: string, forme = `${mot}s`) => `${n} ${n > 1 ? forme : mot}`;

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
  lieux: Record<string, PassageLieu[]>;
  lieuxSansPassage: LieuCle[];
}

/** « Châtelet → Tour St-Jacques → Hôtel de Ville », sans couper un nom. */
function Trajet({ e }: { e: { zones: ZoneId[]; lieux: string[] } }) {
  return etapesEquipe(e).map((t, i) => (
    <Fragment key={`${t.sorte}-${t.id}`}>
      {i > 0 && " → "}
      <span className="whitespace-nowrap">{nomEtape(t)}</span>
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
        <Trajet e={e} />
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
      href="/coordination?vue=fil"
      className="flex items-center gap-3 rounded-2xl border border-sable bg-papier px-3 py-2.5 transition-colors hover:border-or"
    >
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#EFE9F6] text-[#5F4683]">
        <HandHelping className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-bold leading-snug text-encre">{total > 1 ? `${total} personnes à aider` : "1 personne à aider"}</span>
        <span className="block text-[13.5px] leading-snug text-encre-douce">
          {total > 1 ? "Signalées" : "Signalée"} sur le site · {etat} · détail avec le code d’équipe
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
  periode,
  onPeriode,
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
  onPasser,
  onItineraire,
  onEtat,
  onSignalement,
  onCode,
  enCours,
}: {
  couverture: Couverture;
  monEquipe?: EquipeSoir;
  periode: Periode;
  onPeriode: (p: Periode) => void;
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
  /** « J'y passe ce soir » depuis la carte agrandie : ouvre l'annonce avec ce lieu ou cette zone. */
  onPasser: (etape: Etape) => void;
  onItineraire: () => void;
  onEtat: (m: Message, etat: EtatSuivi) => void;
  onSignalement: (s: SignalementEquipes, action: "prendre" | "resoudre") => void;
  onCode: () => void;
  enCours: string | null;
}) {
  const { equipes, lieuxSansPassage } = couverture;
  const prevues = periode === "soir" ? tournees.filter((t) => t.soir) : tournees;
  const quand = periode === "soir" ? "ce soir" : "aujourd’hui";
  const couverts = LIEUX_CLES.length - lieuxSansPassage.length;
  const [agrandie, setAgrandie] = useState(false);
  const [lieuVise, setLieuVise] = useState<string>();
  // Sans le code : les signalements de personnes ne comptent que par leur nombre.
  const reserves = !verrouille && suiviSignalements ? suiviSignalements.nouveaux + suiviSignalements.enCours : 0;
  const nbASuivre = verrouille ? compteASuivre : suivis.length + reserves;
  const titre = equipes.length
    ? `${pluriel(equipes.length, "équipe")} · ${couverts} lieu${couverts > 1 ? "x" : ""} clé${couverts > 1 ? "s" : ""} sur ${LIEUX_CLES.length}`
    : periode === "soir"
      ? "Aucun itinéraire annoncé ce soir"
      : "Aucun itinéraire annoncé aujourd’hui";

  return (
    <div className="mx-auto grid max-w-[760px] grid-cols-[minmax(0,1fr)] gap-4 lg:max-w-[1120px] lg:grid-cols-2 lg:items-start lg:gap-6">
      {urgentes.length > 0 && (
        <section aria-label="Urgences" className="lg:col-span-2">
          <ListeASuivre elements={urgentes} maintenant={maintenant} onEtat={onEtat} onSignalement={onSignalement} enCours={enCours} />
        </section>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 px-1">
          <div className="flex items-center gap-2">
            <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-[13.5px] text-encre-douce">
              <span>{maintenant ? jourEtHeure(maintenant) : "Ce soir"}</span>
              {horsLigne ? (
                <span className="flex items-center gap-1 rounded-full bg-creme-fonce px-2 py-0.5 text-[12.5px] font-bold text-encre">
                  <WifiOff className="h-3 w-3" aria-hidden />
                  Hors ligne{majLe ? ` · ${heureParis(majLe)}` : ""}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[12.5px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3FAE6A]" aria-hidden />À jour
                </span>
              )}
            </p>
            <div role="radiogroup" aria-label="Période" className="flex flex-shrink-0 rounded-full border border-sable bg-creme-fonce p-0.5">
              {(
                [
                  ["jour", "Aujourd’hui", "toute la journée"],
                  ["soir", "Ce soir", "départs dès 17 h 30"],
                ] as const
              ).map(([p, nom, detail]) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={periode === p}
                  aria-label={`${nom}, ${detail}`}
                  title={detail}
                  onClick={() => onPeriode(p)}
                  className={`h-9 rounded-full px-3 text-[14px] font-bold transition-colors ${
                    periode === p ? "bg-nuit text-white shadow-sm" : "text-encre-douce hover:text-nuit"
                  }`}
                >
                  {nom}
                </button>
              ))}
            </div>
          </div>
          <h2 className="font-display text-[20px] font-extrabold leading-tight text-nuit">{titre}</h2>
        </div>

        <section aria-labelledby="titre-qui" className="overflow-hidden rounded-[18px] border border-sable bg-papier">
          <h2 id="titre-qui" className="sr-only">
            Qui passe où {quand}
          </h2>
          <button
            type="button"
            onClick={() => setAgrandie(true)}
            className="relative block w-full overflow-hidden border-b border-sable text-left outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-or/40"
            aria-label={`Agrandir la carte : qui passe où ${quand}`}
          >
            <CarteZones
              couleurs={couverture.couleurs}
              itineraires={equipes}
              lieux={couverture.lieux}
              nomsZones={false}
              viewBox={`0 -8 ${L} 338`}
              marqueurs={verrouille ? {} : marqueurs}
              titre={`Les zones et les lieux clés du secteur, et qui y passe ${quand}`}
            />
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-nuit/90 px-2.5 py-1.5 text-[13px] font-bold text-white shadow">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden />
              Agrandir
            </span>
          </button>
          <div className="flex flex-col gap-2.5 px-3 py-2.5 lg:px-4">
            {lieuxSansPassage.length > 0 && lieuxSansPassage.length < LIEUX_CLES.length && (
              <button
                type="button"
                onClick={() => {
                  setLieuVise(lieuxSansPassage[0].id);
                  setAgrandie(true);
                }}
                className="truncate text-left text-[13.5px] leading-snug text-encre-douce"
              >
                <strong className="font-bold text-coeur-fonce">Personne {quand} :</strong> {lieuxSansPassage.map((l) => l.court).join(", ")}
              </button>
            )}
            {equipes.length > 0 ? (
              <ul className="flex flex-col gap-2.5 border-t border-sable pt-2.5">
                {equipes.map((e) => (
                  <LigneEquipe key={`${e.nom}-${e.creeLe}`} e={e} moi={e === monEquipe} />
                ))}
              </ul>
            ) : (
              <p className="border-t border-sable pt-2.5 text-[14px] leading-snug text-encre-douce">Personne n’a encore annoncé son itinéraire {quand}.</p>
            )}
          </div>
          {prevues.length > 0 && (
            <div className="mx-3 border-t border-sable pb-1.5 pt-2 lg:mx-4">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-encre-douce">Prévues d’après les fiches</p>
              <ul>
                {prevues.map((t) => (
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
        </section>
        {agrandie && (
          <CarteAgrandie
            couverture={couverture}
            quand={quand}
            marqueurs={verrouille ? {} : marqueurs}
            lieuInitial={lieuVise}
            verrouille={verrouille}
            onFermer={() => {
              setAgrandie(false);
              setLieuVise(undefined);
            }}
            onZone={(z) => {
              setAgrandie(false);
              onZone(z);
            }}
            onPasser={(etape) => {
              setAgrandie(false);
              onPasser(etape);
            }}
          />
        )}

        <button
          type="button"
          onClick={onItineraire}
          className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-or font-display text-[16.5px] font-extrabold text-nuit transition-colors hover:bg-or-vif"
        >
          <Route className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          {monEquipe ? "Modifier mon itinéraire" : "Annoncer mon itinéraire"}
        </button>
        <p className="-mt-1 px-1 text-[13px] text-encre-pale">Un plan, pas une position : personne n’est suivi.</p>
        <Link
          href="/coordination/samu-social"
          className="flex items-center gap-3 rounded-2xl border border-sable bg-papier px-3.5 py-3 transition-colors hover:border-or"
        >
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-coeur-pale text-coeur-fonce">
            <HandHelping className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15.5px] font-bold text-nuit">Signaler au Samu social</span>
            <span className="block text-[13.5px] leading-snug text-encre-douce">Quand appeler, quand écrire, et l’e-mail de signalement</span>
          </span>
          <ChevronRight className="h-5 w-5 flex-shrink-0 text-encre-pale" aria-hidden />
        </Link>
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
          href="/coordination/contacts"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-sable-fonce bg-papier text-[15px] font-bold text-encre hover:border-or"
        >
          <Users className="h-[18px] w-[18px]" aria-hidden />
          Contacts des maraudes et associations
        </Link>
      </div>
    </div>
  );
}

// ── La carte agrandie ────────────────────────────────────────────────────────

type Vue = { x: number; y: number; w: number; h: number };
type Choix = { sorte: "lieu"; id: string } | { sorte: "zone"; id: ZoneId } | null;

/** La vue qui montre tout le schéma dans un cadre de largeur `cl` et de hauteur `ch`. */
function vueEntiere(cl: number, ch: number): Vue {
  if (!cl || !ch) return { x: 0, y: 0, w: L, h: H };
  const ratio = ch / cl;
  if (ratio > H / L) {
    const h = L * ratio;
    return { x: 0, y: (H - h) / 2, w: L, h };
  }
  const w = H / ratio;
  return { x: (L - w) / 2, y: 0, w, h: H };
}

/**
 * Toucher la carte de « Ce soir » l'ouvre en plein écran : on pince (ou on
 * utilise + et −) pour zoomer, on glisse pour se déplacer ; un lieu ou une
 * zone touché dit qui y passe ce soir, et à quelle étape.
 */
function CarteAgrandie({
  couverture,
  quand,
  marqueurs,
  lieuInitial,
  verrouille,
  onFermer,
  onZone,
  onPasser,
}: {
  couverture: Couverture;
  /** « ce soir » ou « aujourd’hui » */
  quand: string;
  marqueurs: Partial<Record<ZoneId, string>>;
  lieuInitial?: string;
  verrouille: boolean;
  onFermer: () => void;
  onZone: (z: ZoneId) => void;
  onPasser: (etape: Etape) => void;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const [taille, setTaille] = useState({ l: 0, h: 0 });
  const [vue, setVue] = useState<Vue | null>(null);
  const [choix, setChoix] = useState<Choix>(lieuInitial ? { sorte: "lieu", id: lieuInitial } : null);
  const doigts = useRef(new Map<number, { x: number; y: number }>());
  const deplace = useRef(0);
  const fermer = useRef(onFermer);
  useEffect(() => {
    fermer.current = onFermer;
  });

  useEffect(() => {
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer.current();
    };
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.body.style.overflow = debordement;
    };
  }, []);

  // La taille du cadre, puis la vue de départ : tout le secteur (ou le lieu visé, un peu zoomé).
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const mesurer = () => setTaille({ l: el.clientWidth, h: el.clientHeight });
    mesurer();
    const obs = new ResizeObserver(mesurer);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const entiere = vueEntiere(taille.l, taille.h);
  const courante = vue ?? entiere;
  useEffect(() => {
    if (!taille.l || vue || !lieuInitial || !LIEU[lieuInitial]) return;
    const base = vueEntiere(taille.l, taille.h);
    const w = base.w / 2.2;
    const h = base.h / 2.2;
    setVue({ x: LIEU[lieuInitial].x - w / 2, y: LIEU[lieuInitial].y - h / 2, w, h });
  }, [taille, vue, lieuInitial]);

  /** Zoomer d'un facteur autour d'un point du cadre (en pixels). */
  const zoomer = (facteur: number, px = taille.l / 2, py = taille.h / 2) => {
    setVue((v0) => {
      const v = v0 ?? entiere;
      const w = Math.min(entiere.w * 1.1, Math.max(entiere.w / 6, v.w * facteur));
      const f = w / v.w;
      const h = v.h * f;
      const sx = v.x + (px / taille.l) * v.w;
      const sy = v.y + (py / taille.h) * v.h;
      return borner({ x: sx - (sx - v.x) * f, y: sy - (sy - v.y) * f, w, h });
    });
  };
  /** La carte ne part pas hors du cadre. */
  const borner = (v: Vue): Vue => {
    const marge = 0.25;
    const minX = Math.min(0, L - v.w) - v.w * marge;
    const maxX = Math.max(0, L - v.w) + v.w * marge;
    const minY = Math.min(0, H - v.h) - v.h * marge;
    const maxY = Math.max(0, H - v.h) + v.h * marge;
    return { ...v, x: Math.min(maxX, Math.max(minX, v.x)), y: Math.min(maxY, Math.max(minY, v.y)) };
  };

  const position = (e: React.PointerEvent) => {
    const r = cadre.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const surAppui = (e: React.PointerEvent) => {
    doigts.current.set(e.pointerId, position(e));
    if (doigts.current.size === 1) deplace.current = 0;
  };
  const surMouvement = (e: React.PointerEvent) => {
    const avant = doigts.current.get(e.pointerId);
    if (!avant || !taille.l) return;
    const ici = position(e);
    if (doigts.current.size === 1) {
      const dx = ici.x - avant.x;
      const dy = ici.y - avant.y;
      deplace.current += Math.abs(dx) + Math.abs(dy);
      if (deplace.current > 6) setVue((v0) => {
        const v = v0 ?? entiere;
        const s = v.w / taille.l;
        return borner({ ...v, x: v.x - dx * s, y: v.y - dy * s });
      });
    } else if (doigts.current.size === 2) {
      const [a, b] = [...doigts.current.entries()];
      const autre = a[0] === e.pointerId ? b[1] : a[1];
      const d0 = Math.hypot(avant.x - autre.x, avant.y - autre.y);
      const d1 = Math.hypot(ici.x - autre.x, ici.y - autre.y);
      deplace.current += 10;
      if (d0 > 0 && d1 > 0) zoomer(d0 / d1, (ici.x + autre.x) / 2, (ici.y + autre.y) / 2);
    }
    doigts.current.set(e.pointerId, ici);
  };
  const surLacher = (e: React.PointerEvent) => {
    doigts.current.delete(e.pointerId);
  };

  const echelle = Math.min(1, courante.w / entiere.w);
  const choisir = (c: Choix) => {
    if (deplace.current > 6) return; // un glissé, pas un toucher
    setChoix(c);
  };
  const { equipes, lieuxSansPassage } = couverture;
  const zoneChoisie = choix?.sorte === "zone" ? choix.id : undefined;
  const passagesZone = zoneChoisie ? equipes.filter((e) => e.zones.includes(zoneChoisie)) : [];
  const lieuChoisi = choix?.sorte === "lieu" ? LIEU[choix.id] : undefined;
  const passages = lieuChoisi ? couverture.lieux[lieuChoisi.id] ?? [] : [];
  const etapeDe = (e: EquipeSoir, t: Etape) => {
    const etapes = etapesEquipe(e);
    const i = etapes.findIndex((x) => x.sorte === t.sorte && x.id === t.id);
    return i >= 0 ? `étape ${i + 1} sur ${etapes.length}` : "passe dans la zone";
  };
  const bouton = "flex h-11 w-11 items-center justify-center text-nuit hover:bg-creme";

  return (
    <div className="fixed inset-0 z-[1400] flex items-stretch justify-center lg:items-center lg:p-6" role="dialog" aria-modal="true" aria-label={`Qui passe où ${quand}`}>
      <button type="button" className="absolute inset-0 hidden bg-nuit-profonde/60 lg:block" onClick={onFermer} aria-label="Fermer" tabIndex={-1} />
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-nuit lg:h-[min(92dvh,900px)] lg:max-w-3xl lg:rounded-[24px]">
        <div className="flex items-center gap-3 px-4 pb-2.5 pt-[calc(10px+env(safe-area-inset-top))] text-white lg:pt-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[19px] font-extrabold leading-tight">Qui passe où {quand}</h2>
            <p className="text-[13px] text-nuit-texte">Pincez pour zoomer, touchez un lieu.</p>
          </div>
          <button type="button" onClick={onFermer} className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-nuit-claire hover:bg-[#2C3C6A]" aria-label="Fermer">
            <X className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          </button>
        </div>
        <div
          ref={cadre}
          className="relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-white"
          onPointerDown={surAppui}
          onPointerMove={surMouvement}
          onPointerUp={surLacher}
          onPointerCancel={surLacher}
          onPointerLeave={surLacher}
          onWheel={(e) => {
            const r = cadre.current!.getBoundingClientRect();
            zoomer(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
          }}
        >
          {taille.l > 0 && (
            <CarteZones
              viewBox={`${courante.x} ${courante.y} ${courante.w} ${courante.h}`}
              remplir
              echelle={echelle}
              couleurs={couverture.couleurs}
              itineraires={equipes}
              lieux={couverture.lieux}
              marqueurs={marqueurs}
              zoneActive={zoneChoisie}
              lieuActif={lieuChoisi?.id}
              onZone={(z) => choisir({ sorte: "zone", id: z })}
              onLieu={(id) => choisir({ sorte: "lieu", id })}
              titre="Carte agrandie des zones et des lieux clés"
            />
          )}
          <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-xl border border-sable bg-papier shadow-md">
            <button type="button" className={bouton} onClick={() => zoomer(1 / 1.6)} aria-label="Zoomer">
              <Plus className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" className={`${bouton} border-t border-sable`} onClick={() => zoomer(1.6)} aria-label="Dézoomer">
              <Minus className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
        <div className="max-h-[42dvh] overflow-y-auto rounded-t-[22px] bg-papier px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 text-encre lg:rounded-none">
          {lieuChoisi || zoneChoisie ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-display text-[18px] font-extrabold leading-tight text-nuit">
                    <MapPin className="h-[18px] w-[18px] flex-shrink-0 text-coeur" aria-hidden />
                    {lieuChoisi ? lieuChoisi.nom : NOM_ZONE[zoneChoisie!]}
                  </p>
                  {lieuChoisi && <p className="mt-0.5 text-[13.5px] text-encre-douce">Zone {NOM_ZONE[lieuChoisi.zone]}</p>}
                </div>
                {lieuChoisi && (
                  <a
                    href={lienItineraire(lieuChoisi.lat, lieuChoisi.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full bg-nuit px-3 text-[14px] font-bold text-white hover:bg-nuit-claire"
                  >
                    <Navigation className="h-4 w-4" aria-hidden />Y aller
                  </a>
                )}
                <button type="button" onClick={() => setChoix(null)} className="h-9 px-1 text-[14px] font-bold text-encre-douce hover:text-nuit">
                  Fermer
                </button>
              </div>
              {(lieuChoisi ? passages.map((p) => p.equipe) : passagesZone).length ? (
                <ul className="flex flex-col gap-1.5">
                  {(lieuChoisi ? passages.map((p) => p.equipe) : passagesZone).map((e) => (
                    <li key={`${e.nom}-${e.creeLe}`} className="flex items-baseline gap-2 text-[15px] leading-snug">
                      <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
                      <span>
                        <strong className="font-bold">{e.nom}</strong>
                        <span className="text-encre-douce">
                          {e.depart && ` · départ ${heureCourte(e.depart)}`} ·{" "}
                          {lieuChoisi ? etapeDe(e, { sorte: "lieu", id: lieuChoisi.id }) : `${pluriel(etapesEquipe(e).length, "étape")}`}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[15px] font-semibold text-coeur-fonce">Personne n’a annoncé de passage ici {quand}.</p>
              )}
              <div className="mt-1 flex gap-2">
                {!verrouille && (
                  <button
                    type="button"
                    onClick={() => onPasser(lieuChoisi ? { sorte: "lieu", id: lieuChoisi.id } : { sorte: "zone", id: zoneChoisie! })}
                    className="flex h-12 flex-[1.2] items-center justify-center gap-2 rounded-2xl bg-or font-display text-[15.5px] font-extrabold text-nuit hover:bg-or-vif"
                  >
                    <Route className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
                    J’y passe ce soir
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onZone(lieuChoisi ? lieuChoisi.zone : zoneChoisie!)}
                  className="flex h-12 flex-1 items-center justify-center rounded-2xl border-[1.5px] border-nuit px-2 text-center font-display text-[14.5px] font-bold leading-tight text-nuit hover:bg-creme"
                >
                  {verrouille ? "Voir la zone" : "La zone, ce qui y est à suivre"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {lieuxSansPassage.length === LIEUX_CLES.length ? null : lieuxSansPassage.length ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 text-[13.5px] font-bold text-coeur-fonce">Personne {quand} :</span>
                  {lieuxSansPassage.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setChoix({ sorte: "lieu", id: l.id })}
                      className="rounded-full border border-coeur-bord bg-coeur-pale px-2.5 py-1 text-[13.5px] font-semibold leading-none text-coeur-fonce"
                    >
                      {l.court}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] font-bold text-sauge-fonce">Tous les lieux clés ont une équipe {quand}.</p>
              )}
              {equipes.length > 0 ? (
                <ul className="flex flex-col gap-1">
                  {equipes.map((e) => (
                    <li key={`${e.nom}-${e.creeLe}`} className="flex items-baseline gap-2 text-[14px] leading-snug">
                      <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
                      <span>
                        <strong className="font-bold">{e.nom}</strong>
                        <span className="text-encre-douce">{e.depart && ` · départ ${heureCourte(e.depart)}`}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-encre-douce">Personne n’a encore annoncé son itinéraire {quand}.</p>
              )}
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-encre-douce">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#2F6E9E]" aria-hidden />une équipe y passe</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-coeur bg-white" aria-hidden />personne</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#2F6E9E] opacity-60" aria-hidden />zone annoncée, lieu non précisé</span>
              </p>
            </div>
          )}
        </div>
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
 * de départ, et les lieux clés (ou zones) touchés dans l'ordre, sur une carte sombre qui
 * montre ce que les autres équipes couvrent déjà.
 */
export function FeuilleItineraire({
  identite: identiteConnue,
  autres,
  etapesInitiales = [],
  departInitial,
  maintenant,
  onFermer,
  onEnvoyer,
}: {
  /** L'équipe déjà connue sur ce téléphone (sinon, demandée ici). */
  identite: Identite | null;
  autres: EquipeSoir[];
  etapesInitiales?: Etape[];
  departInitial?: string;
  maintenant: number | null;
  onFermer: () => void;
  onEnvoyer: (corps: { type: "trajet"; zones: ZoneId[]; lieux: string[]; depart?: string; texte: string }, identite?: Identite) => Promise<string | null>;
}) {
  const [identite, setIdentite] = useState<Identite>(identiteConnue ?? { auteur: "" });
  const [edition, setEdition] = useState(!identiteConnue);
  const [depart, setDepart] = useState<string>(departInitial ?? "maintenant");
  const [etapes, setEtapes] = useState<Etape[]>(etapesInitiales);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const heures = heuresDeDepart(maintenant);
  if (departInitial && !heures.includes(departInitial)) heures.unshift(departInitial);
  const couvert: Partial<Record<ZoneId, string>> = {};
  for (const e of autres) for (const z of e.zones) couvert[z] = e.couleur;

  const lieuxAutres = Object.fromEntries(LIEUX_CLES.map((l) => [l.id, passagesLieu(autres, l)]));
  const personne = LIEUX_CLES.filter((l) => !lieuxAutres[l.id].length);
  // Un lieu touché remplace sa zone dans le trajet ; une zone se touche quand aucun de ses lieux n'est choisi.
  const basculerZone = (z: ZoneId) =>
    setEtapes((l) => {
      if (l.some((e) => e.sorte === "lieu" && LIEU[e.id].zone === z)) return l;
      return l.some((e) => e.sorte === "zone" && e.id === z) ? l.filter((e) => !(e.sorte === "zone" && e.id === z)) : [...l, { sorte: "zone", id: z }];
    });
  const basculerLieu = (id: string) =>
    setEtapes((l) => {
      if (l.some((e) => e.sorte === "lieu" && e.id === id)) return l.filter((e) => !(e.sorte === "lieu" && e.id === id));
      const z = LIEU[id].zone;
      const i = l.findIndex((e) => e.sorte === "zone" && e.id === z);
      if (i >= 0) return [...l.slice(0, i), { sorte: "lieu", id }, ...l.slice(i + 1)];
      return [...l, { sorte: "lieu", id }];
    });
  const heureDepart = depart === "maintenant" ? (maintenant ? hhmm(minutesParis(maintenant)) : undefined) : depart;
  const trajet = etapes.map(nomEtape).join(" → ");
  const zones = [...new Set(etapes.map((e) => (e.sorte === "lieu" ? LIEU[e.id].zone : e.id)))];
  const lieux = etapes.flatMap((e) => (e.sorte === "lieu" ? [e.id] : []));
  const combles = lieux.filter((l) => !lieuxAutres[l].length).length;

  const envoyer = async () => {
    setErreur(null);
    if (identite.auteur.trim().length < 2) {
      setEdition(true);
      return setErreur("Indiquez votre prénom.");
    }
    if (!etapes.length) return setErreur("Touchez au moins un lieu ou une zone sur la carte.");
    setEnvoi(true);
    const texte = [heureDepart ? `Départ ${heureCourte(heureDepart)}` : null, trajet].filter(Boolean).join(" · ");
    const changee =
      !identiteConnue || identiteConnue.auteur !== identite.auteur.trim() || (identiteConnue.organisation ?? "") !== (identite.organisation ?? "").trim();
    const e = await onEnvoyer({ type: "trajet", zones, lieux, depart: heureDepart, texte }, changee ? identite : undefined);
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
            {etapes.length > 0 ? (
              <button type="button" onClick={() => setEtapes([])} className="text-[14.5px] font-bold text-or hover:text-or-vif">
                Effacer
              </button>
            ) : (
              <span className="text-[14px] text-nuit-doux">Touchez dans l’ordre</span>
            )}
          </div>
          <div className="mx-auto w-full max-w-[400px]">
            <CarteZones
              theme="nuit"
              selection
              couleurs={couvert}
              lieux={lieuxAutres}
              etapes={etapes}
              nomsZones={false}
              onZone={basculerZone}
              onLieu={basculerLieu}
              titre="Carte du secteur : touchez les lieux de votre trajet, dans l’ordre (ou une zone sans lieu)"
            />
          </div>
          <p className="text-[14px] leading-snug text-nuit-texte">
            Touchez les lieux dans l’ordre de passage ; touchez une zone pour un passage sans lieu précis.
            {personne.length > 0 && (
              <>
                {" "}
                <span className="font-semibold text-[#FF9EA3]">En pointillé : personne ce soir ({personne.map((l) => l.court).join(", ")}).</span>
              </>
            )}
          </p>
          <p className="text-[14.5px] leading-snug text-nuit-texte">
            <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#2B5A86] align-[1px]" aria-hidden />
            {autres.length
              ? `Déjà couvert : ${autres.map((e) => `${e.nom}${e.depart ? ` (${heureCourte(e.depart)})` : ""}`).join(", ")}`
              : "Aucune autre équipe n’a encore annoncé son trajet."}
          </p>
          {trajet && (
            <div className="rounded-xl bg-[#1C2A4D] px-3.5 py-2.5">
              <p className="text-[15.5px] font-semibold leading-snug text-white">{trajet}</p>
              {combles > 0 && (
                <p className="mt-1 text-[14px] font-semibold text-[#8FD3A6]">
                  Vous couvrez {pluriel(combles, "lieu", "lieux")} où personne ne passe ce soir.
                </p>
              )}
            </div>
          )}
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
          <CarteZones couleurs={couverture.couleurs} lieux={couverture.lieux} nomsZones={false} zoneActive={zone} onZone={onZone} titre="Schéma des zones : touchez une autre zone" />
        </div>
        <section className="flex flex-col gap-1.5">
          <p className={etiquette}>Passages ce soir</p>
          {passages.length ? (
            <ul className="flex flex-col gap-1">
              {passages.map((e) => (
                <li key={`${e.nom}-${e.creeLe}`} className="flex items-baseline gap-2 text-[15px] leading-snug text-encre">
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: e.couleur }} aria-hidden />
                  <span>
                    <strong className="font-bold">{e.nom}</strong>
                    {e.depart && ` · départ ${heureCourte(e.depart)}`}
                    {" · "}
                    {etapesEquipe(e)
                      .filter((t) => (t.sorte === "lieu" ? LIEU[t.id].zone === zone : t.id === zone))
                      .map(nomEtape)
                      .join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-encre-douce">Personne n’a annoncé de passage ici ce soir.</p>
          )}
          {LIEUX_CLES.some((l) => l.zone === zone) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {LIEUX_CLES.filter((l) => l.zone === zone).map((l) => {
                const couvert = (couverture.lieux[l.id] ?? []).length > 0;
                return (
                  <span
                    key={l.id}
                    className={`rounded-full border px-2.5 py-1 text-[13.5px] font-semibold leading-none ${
                      couvert ? "border-sable-fonce bg-creme text-encre" : "border-coeur-bord bg-coeur-pale text-coeur-fonce"
                    }`}
                  >
                    {l.court} · {couvert ? "couvert" : "personne"}
                  </span>
                );
              })}
            </div>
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
    if (r.donnees.verrouille || r.donnees.codeInvalide) return setErreur("Ce n’est pas le bon code. Demandez-le à votre responsable ou à l’équipe Veille Paris Centre.");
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
      sousTitre="Le fil, les lieux précis et les gestes des équipes sont réservés aux maraudes. Il reste sur ce téléphone."
      onFermer={onFermer}
    >
      <div className="flex flex-col gap-3.5">
        <FormulaireCode onValide={onValide} message={message} />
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
