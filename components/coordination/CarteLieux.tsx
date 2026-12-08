"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import { LIEU, LIEUX_CLES } from "@/data/lieux";
import type { MaraudeDuSoir } from "@/data/maraudesInscrites";
import { STYLE_CARTE_CREME, webglDisponible } from "@/lib/styleCarte";

/**
 * La carte du quartier ce soir : le vrai plan de Paris (fond crème, comme la
 * carte « Orienter ») et les lieux clés, colorés par les maraudes qui les
 * couvrent (une part de couleur par maraude). Personne : cerclé de rouge en
 * tirets. Pas de trajet : chaque maraude inscrit seulement ses lieux.
 * En mode choix, on touche les lieux pour les cocher.
 */

export interface ChoixLieux {
  lieux: string[];
  onLieu: (id: string) => void;
}

interface Props {
  maraudes: MaraudeDuSoir[];
  passages: Record<string, MaraudeDuSoir[]>;
  /** Une maraude mise en avant : ses lieux restent vifs, les autres pâlissent. */
  focus?: string | null;
  onLieu?: (id: string) => void;
  choix?: ChoixLieux;
  className?: string;
}

type Cote = "haut" | "bas" | "droite" | "gauche";
const COTES: Cote[] = ["haut", "bas", "droite", "gauche"];
const RAYON = 11;

const echapper = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function etiquette(texte: string, couleur: string, cote: Cote) {
  const place = {
    haut: `left:50%;bottom:${RAYON + 5}px;transform:translateX(-50%)`,
    bas: `left:50%;top:${RAYON + 5}px;transform:translateX(-50%)`,
    droite: `left:${RAYON + 6}px;top:50%;transform:translateY(-50%)`,
    gauche: `right:${RAYON + 6}px;top:50%;transform:translateY(-50%)`,
  }[cote];
  return `<span style="position:absolute;pointer-events:none;${place};white-space:nowrap;font:700 12.5px/1 var(--font-sans, system-ui);color:${couleur};text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 2px #fff">${echapper(texte)}</span>`;
}

/** Le texte d'un lieu : son nom court, et « ×2 » quand plusieurs maraudes y passent. */
const texteLieu = (id: string, nb: number, choix: boolean) => `${LIEU[id].court}${!choix && nb > 1 ? ` ×${nb}` : ""}`;

/** Une part de disque par maraude. */
function fond(couleurs: string[]): string {
  if (couleurs.length === 1) return couleurs[0];
  const part = 360 / couleurs.length;
  return `conic-gradient(${couleurs.map((c, i) => `${c} ${i * part}deg ${(i + 1) * part}deg`).join(",")})`;
}

function iconeLieu(id: string, couleurs: string[], etat: { choix?: boolean; pris?: boolean; pale?: boolean }, cote: Cote | null): L.DivIcon {
  const d = RAYON * 2;
  let rond: string;
  let couleurTexte = "#15203B";
  if (etat.choix) {
    rond = etat.pris
      ? `<span style="display:flex;width:${d}px;height:${d}px;align-items:center;justify-content:center;border-radius:50%;background:#15203B;border:2.5px solid #fff;box-shadow:0 1px 4px rgb(0 0 0/.35)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#EEBA4A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>`
      : `<span style="display:block;width:${d}px;height:${d}px;border-radius:50%;background:#fff;border:2.5px solid #15203B;box-shadow:0 1px 3px rgb(0 0 0/.25)"></span>`;
    if (!etat.pris) couleurTexte = "#4B5263";
  } else if (couleurs.length === 0) {
    rond = `<span style="display:block;width:${d}px;height:${d}px;border-radius:50%;background:#fff;border:2.5px dashed #C4291C"></span>`;
    couleurTexte = "#B4232B";
  } else {
    rond = `<span style="display:block;width:${d}px;height:${d}px;border-radius:50%;background:${fond(couleurs)};border:2.5px solid #fff;box-shadow:0 1px 4px rgb(0 0 0/.35)"></span>`;
  }
  return L.divIcon({
    html: `<span style="position:relative;display:block;width:${d}px;height:${d}px;opacity:${etat.pale ? 0.3 : 1}">${rond}${cote ? etiquette(texteLieu(id, couleurs.length, !!etat.choix), couleurTexte, cote) : ""}</span>`,
    className: "marqueur-cdp",
    iconSize: [d, d],
    iconAnchor: [RAYON, RAYON],
  });
}

const position = (id: string): [number, number] => [LIEU[id].lat, LIEU[id].lng];

interface Boite {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
const chevauche = (a: Boite, b: Boite) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

/**
 * Où écrire le nom de chaque lieu sans qu'il en recouvre un autre : au-dessus,
 * dessous, à droite, à gauche ; si rien ne tient (carte dézoomée), le nom
 * attend qu'on zoome. Les lieux importants se placent d'abord.
 */
function placerEtiquettes(map: L.Map, lieux: { id: string; texte: string; priorite: number }[]): Map<string, Cote | null> {
  const points = new Map(lieux.map((l) => [l.id, map.latLngToContainerPoint(position(l.id))]));
  const r = RAYON + 2;
  const prises: Boite[] = [...points.values()].map((p) => ({ x1: p.x - r, y1: p.y - r, x2: p.x + r, y2: p.y + r }));
  const resultat = new Map<string, Cote | null>();
  for (const l of [...lieux].sort((a, b) => b.priorite - a.priorite)) {
    const p = points.get(l.id)!;
    const w = l.texte.length * 7 + 4;
    const h = 15;
    const boites: Record<Cote, Boite> = {
      haut: { x1: p.x - w / 2, y1: p.y - RAYON - 4 - h, x2: p.x + w / 2, y2: p.y - RAYON - 4 },
      bas: { x1: p.x - w / 2, y1: p.y + RAYON + 4, x2: p.x + w / 2, y2: p.y + RAYON + 4 + h },
      droite: { x1: p.x + RAYON + 5, y1: p.y - h / 2, x2: p.x + RAYON + 5 + w, y2: p.y + h / 2 },
      gauche: { x1: p.x - RAYON - 5 - w, y1: p.y - h / 2, x2: p.x - RAYON - 5, y2: p.y + h / 2 },
    };
    const cote = COTES.find((c) => !prises.some((b) => chevauche(b, boites[c]))) ?? null;
    if (cote) prises.push(boites[cote]);
    resultat.set(l.id, cote);
  }
  return resultat;
}

/** Le plan de Paris en tuiles classiques : si le fond vectoriel ne peut pas s'afficher. */
function fondClassique(map: L.Map) {
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    className: "tuiles-douces",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
}

export default function CarteLieux({ maraudes, passages, focus, onLieu, choix, className = "h-[46svh]" }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const calque = useRef<L.LayerGroup | null>(null);
  const rappels = useRef({ onLieu, choix });
  useEffect(() => {
    rappels.current = { onLieu, choix };
  });

  useEffect(() => {
    if (!conteneur.current) return;
    const limites = L.latLngBounds(LIEUX_CLES.map((l) => [l.lat, l.lng] as [number, number]));
    const map = L.map(conteneur.current, {
      zoomControl: false,
      minZoom: 13,
      maxZoom: 19,
      zoomSnap: 0.25,
      maxBounds: limites.pad(1.5),
    });
    L.control.zoom({ position: "bottomright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" }).addTo(map);
    let minuteur: number | undefined;
    if (webglDisponible()) {
      // Le plan crème de l'application (tuiles vectorielles), comme sur la carte « Orienter ».
      const couche = L.maplibreGL({ style: STYLE_CARTE_CREME, attributionControl: false }).addTo(map);
      map.attributionControl.addAttribution(
        '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      );
      // Si le plan vectoriel n'a rien pu charger au bout de quelques secondes, le plan classique prend le relais.
      minuteur = window.setTimeout(() => {
        const ml = couche.getMaplibreMap();
        if (!ml.isStyleLoaded() || !ml.areTilesLoaded()) {
          map.removeLayer(couche);
          fondClassique(map);
        }
      }, 8000);
    } else {
      fondClassique(map);
    }
    map.fitBounds(limites, { padding: [30, 26] });
    calque.current = L.layerGroup().addTo(map);
    carte.current = map;
    // La carte peut naître dans un cadre qui change encore de taille.
    const observateur = new ResizeObserver(() => map.invalidateSize());
    observateur.observe(conteneur.current);
    return () => {
      window.clearTimeout(minuteur);
      observateur.disconnect();
      map.remove();
      carte.current = null;
      calque.current = null;
    };
  }, []);

  // Les lieux : redessinés à chaque changement, noms replacés à chaque zoom.
  useEffect(() => {
    const groupe = calque.current;
    const map = carte.current;
    if (!groupe || !map) return;
    groupe.clearLayers();
    const lieux = LIEUX_CLES.map((l, i) => {
      const qui = passages[l.id] ?? [];
      const pris = !!choix?.lieux.includes(l.id);
      const pale = !choix && !!focus && !qui.some((m) => m.id === focus);
      // D'abord les lieux cochés, ou ceux où personne ne passe ; puis l'ordre de la liste.
      const priorite = (choix ? (pris ? 100 : 0) : qui.length === 0 ? 100 : 0) + (pale ? -50 : 0) - i;
      const couleurs = choix ? [] : qui.map((m) => m.couleur);
      return { l, couleurs, pris, pale, priorite, texte: texteLieu(l.id, couleurs.length, !!choix) };
    });
    const marqueurs = lieux.map(({ l, couleurs, pris, pale }) => {
      const marqueur = L.marker([l.lat, l.lng], {
        icon: iconeLieu(l.id, couleurs, { choix: !!choix, pris, pale }, null),
        title: l.nom,
        alt: l.nom,
        zIndexOffset: pale ? 0 : 500,
      });
      marqueur.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (rappels.current.choix) rappels.current.choix.onLieu(l.id);
        else rappels.current.onLieu?.(l.id);
      });
      marqueur.addTo(groupe);
      return { marqueur, l, couleurs, pris, pale };
    });
    const replacer = () => {
      const cotes = placerEtiquettes(
        map,
        lieux.map(({ l, texte, priorite }) => ({ id: l.id, texte, priorite })),
      );
      for (const m of marqueurs) m.marqueur.setIcon(iconeLieu(m.l.id, m.couleurs, { choix: !!choix, pris: m.pris, pale: m.pale }, cotes.get(m.l.id) ?? null));
    };
    replacer();
    map.on("zoomend", replacer);
    return () => {
      map.off("zoomend", replacer);
    };
  }, [maraudes, passages, focus, choix]);

  return <div ref={conteneur} className={`w-full ${className}`} role="application" aria-label="Carte des lieux couverts par les maraudes ce soir" />;
}
