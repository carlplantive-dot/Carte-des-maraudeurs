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
 * La carte du quartier ce soir : le vrai plan (fond crème, comme la carte
 * « Orienter »), les trajets de chaque groupe de chaque maraude, et les
 * lieux clés (cerclés de rouge en tirets quand personne n'y passe).
 * En mode édition, on touche les lieux dans l'ordre pour tracer un trajet.
 */

export interface EditionTrajet {
  /** Le trajet en cours de tracé. */
  lieux: string[];
  /** Les autres groupes de la même maraude, en pâle. */
  autres: string[][];
  couleur: string;
  onLieu: (id: string) => void;
}

interface Props {
  maraudes: MaraudeDuSoir[];
  passages: Record<string, MaraudeDuSoir[]>;
  /** Une maraude mise en avant : les autres pâlissent. */
  focus?: string | null;
  onMaraude?: (id: string) => void;
  onLieu?: (id: string) => void;
  edition?: EditionTrajet;
  className?: string;
}

/** Tirets des groupes 2, 3… (le groupe 1 en trait plein). */
export const TIRETS = [undefined, "10 7", "2 7", "14 5 2 5", "6 4"];

const echapper = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

type Cote = "haut" | "bas" | "droite" | "gauche";
const COTES: Cote[] = ["haut", "bas", "droite", "gauche"];

function etiquette(texte: string, couleur: string, cote: Cote) {
  const place = {
    haut: "left:50%;bottom:15px;transform:translateX(-50%)",
    bas: "left:50%;top:15px;transform:translateX(-50%)",
    droite: "left:17px;top:50%;transform:translateY(-50%)",
    gauche: "right:17px;top:50%;transform:translateY(-50%)",
  }[cote];
  return `<span style="position:absolute;pointer-events:none;${place};white-space:nowrap;font:700 12px/1 var(--font-sans, system-ui);color:${couleur};text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 2px #fff">${echapper(texte)}</span>`;
}

/** Le texte d'un lieu : son nom court, et « ×2 » quand plusieurs maraudes y passent. */
const texteLieu = (id: string, nb: number, edition: boolean) => `${LIEU[id].court}${!edition && nb > 1 ? ` ×${nb}` : ""}`;

function iconeLieu(id: string, nb: number, edition: { rang: number } | undefined, cote: Cote | null): L.DivIcon {
  let rond: string;
  let couleurTexte = "#15203B";
  if (edition) {
    const pris = edition.rang >= 0;
    rond = pris
      ? `<span style="display:flex;width:24px;height:24px;margin:-5px;align-items:center;justify-content:center;border-radius:50%;background:#15203B;color:#EEBA4A;font:800 12.5px/1 system-ui;border:2px solid #fff">${edition.rang + 1}</span>`
      : `<span style="display:block;width:16px;height:16px;margin:-1px;border-radius:50%;background:#fff;border:2px solid #15203B"></span>`;
    if (!pris) couleurTexte = "#5B6272";
  } else if (nb === 0) {
    rond = `<span style="display:block;width:16px;height:16px;margin:-1px;border-radius:50%;background:#fff;border:2.5px dashed #C4291C"></span>`;
    couleurTexte = "#B4232B";
  } else {
    rond = `<span style="display:block;width:14px;height:14px;border-radius:50%;background:#15203B;border:2px solid #fff;box-shadow:0 1px 3px rgb(0 0 0/.3)"></span>`;
  }
  return L.divIcon({
    html: `<span style="position:relative;display:block;width:14px;height:14px">${rond}${cote ? etiquette(texteLieu(id, nb, !!edition), couleurTexte, cote) : ""}</span>`,
    className: "marqueur-cdp",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function iconeNumero(n: number, couleur: string): L.DivIcon {
  return L.divIcon({
    html: `<span style="display:flex;width:20px;height:20px;align-items:center;justify-content:center;border-radius:50%;background:${couleur};color:#fff;border:2px solid #fff;font:800 11px/1 system-ui;box-shadow:0 1px 3px rgb(0 0 0/.3)">${n}</span>`,
    className: "marqueur-cdp",
    iconSize: [20, 20],
    iconAnchor: [-5, -5],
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
 * Où écrire le nom de chaque lieu sans qu'il en recouvre un autre : on essaie
 * au-dessus, dessous, à droite, à gauche ; si rien ne tient (carte dézoomée),
 * le nom attend qu'on zoome. Les lieux importants se placent d'abord.
 */
function placerEtiquettes(map: L.Map, lieux: { id: string; texte: string; priorite: number }[], pastilles: string[]): Map<string, Cote | null> {
  const points = new Map(lieux.map((l) => [l.id, map.latLngToContainerPoint(position(l.id))]));
  const prises: Boite[] = [...points.values()].map((p) => ({ x1: p.x - 8, y1: p.y - 8, x2: p.x + 8, y2: p.y + 8 }));
  // Les numéros de groupe, posés en bas à droite de la fin de chaque trajet.
  for (const id of pastilles) {
    const p = points.get(id);
    if (p) prises.push({ x1: p.x + 4, y1: p.y + 4, x2: p.x + 26, y2: p.y + 26 });
  }
  const resultat = new Map<string, Cote | null>();
  for (const l of [...lieux].sort((a, b) => b.priorite - a.priorite)) {
    const p = points.get(l.id)!;
    const w = l.texte.length * 6.7 + 4;
    const h = 14;
    const boites: Record<Cote, Boite> = {
      haut: { x1: p.x - w / 2, y1: p.y - 9 - h, x2: p.x + w / 2, y2: p.y - 9 },
      bas: { x1: p.x - w / 2, y1: p.y + 9, x2: p.x + w / 2, y2: p.y + 9 + h },
      droite: { x1: p.x + 10, y1: p.y - h / 2, x2: p.x + 10 + w, y2: p.y + h / 2 },
      gauche: { x1: p.x - 10 - w, y1: p.y - h / 2, x2: p.x - 10, y2: p.y + h / 2 },
    };
    const cote = COTES.find((c) => !prises.some((b) => chevauche(b, boites[c]))) ?? null;
    if (cote) prises.push(boites[cote]);
    resultat.set(l.id, cote);
  }
  return resultat;
}

export default function CarteTrajets({ maraudes, passages, focus, onMaraude, onLieu, edition, className = "h-[52svh]" }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const calque = useRef<L.LayerGroup | null>(null);
  const rappels = useRef({ onMaraude, onLieu, edition });
  useEffect(() => {
    rappels.current = { onMaraude, onLieu, edition };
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
      attributionControl: true,
    });
    L.control.zoom({ position: "bottomright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" }).addTo(map);
    if (webglDisponible()) {
      L.maplibreGL({ style: STYLE_CARTE_CREME, attributionControl: false }).addTo(map);
      map.attributionControl.addAttribution(
        '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      );
    } else {
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "tuiles-douces",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
    }
    map.fitBounds(limites, { padding: [26, 22] });
    calque.current = L.layerGroup().addTo(map);
    carte.current = map;
    // La carte peut naître dans un cadre qui change encore de taille.
    const observateur = new ResizeObserver(() => map.invalidateSize());
    observateur.observe(conteneur.current);
    return () => {
      observateur.disconnect();
      map.remove();
      carte.current = null;
      calque.current = null;
    };
  }, []);

  // Trajets et lieux : redessinés à chaque changement.
  useEffect(() => {
    const groupe = calque.current;
    if (!groupe) return;
    groupe.clearLayers();

    if (edition) {
      for (const autre of edition.autres) {
        if (autre.length > 1) L.polyline(autre.map(position), { color: edition.couleur, weight: 4, opacity: 0.3, interactive: false }).addTo(groupe);
      }
      if (edition.lieux.length > 1) {
        L.polyline(edition.lieux.map(position), { color: "#fff", weight: 9, opacity: 0.9, interactive: false }).addTo(groupe);
        L.polyline(edition.lieux.map(position), { color: edition.couleur, weight: 5, interactive: false }).addTo(groupe);
      }
    } else {
      for (const m of maraudes) {
        const pale = !!focus && focus !== m.id;
        m.groupes.forEach((g, i) => {
          if (!g.lieux.length) return;
          const points = g.lieux.map(position);
          const surClic = (e: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e);
            rappels.current.onMaraude?.(m.id);
          };
          if (points.length > 1) {
            // Une bande invisible plus large : le trajet se touche facilement au doigt.
            L.polyline(points, { color: "#000", weight: 24, opacity: 0, lineCap: "round", lineJoin: "round" }).on("click", surClic).addTo(groupe);
            L.polyline(points, { color: "#fff", weight: 9, opacity: pale ? 0.3 : 0.95, lineCap: "round", lineJoin: "round" })
              .on("click", surClic)
              .addTo(groupe);
            L.polyline(points, {
              color: m.couleur,
              weight: 5,
              opacity: pale ? 0.2 : 1,
              dashArray: TIRETS[i],
              lineCap: "round",
              lineJoin: "round",
            })
              .on("click", surClic)
              .addTo(groupe);
          }
          if (m.groupes.length > 1 && !pale) {
            L.marker(points[points.length - 1], { icon: iconeNumero(i + 1, m.couleur), keyboard: false, zIndexOffset: 1000 })
              .on("click", surClic)
              .addTo(groupe);
          }
        });
      }
    }

    const lieux = LIEUX_CLES.map((l, i) => {
      const rang = edition ? edition.lieux.indexOf(l.id) : -1;
      const nb = passages[l.id]?.length ?? 0;
      // D'abord les lieux du trajet tracé, ou ceux où personne ne passe ; puis l'ordre de la liste.
      const priorite = (edition ? (rang >= 0 ? 100 : 0) : nb === 0 ? 100 : 0) - i;
      return { l, rang, nb, priorite, texte: texteLieu(l.id, nb, !!edition) };
    });
    const marqueurs: { id: string; marqueur: L.Marker; nb: number; rang: number }[] = [];
    const replacer = () => {
      const map = carte.current;
      if (!map) return;
      const cotes = placerEtiquettes(
        map,
        lieux.map(({ l, texte, priorite }) => ({ id: l.id, texte, priorite })),
        edition ? [] : maraudes.flatMap((m) => (m.groupes.length > 1 && (!focus || focus === m.id) ? m.groupes.map((g) => g.lieux[g.lieux.length - 1]) : [])),
      );
      for (const m of marqueurs) m.marqueur.setIcon(iconeLieu(m.id, m.nb, edition ? { rang: m.rang } : undefined, cotes.get(m.id) ?? null));
    };
    for (const { l, rang, nb } of lieux) {
      const marqueur = L.marker([l.lat, l.lng], {
        icon: iconeLieu(l.id, nb, edition ? { rang } : undefined, null),
        title: l.nom,
        alt: l.nom,
        zIndexOffset: edition && rang >= 0 ? 900 : 700,
      });
      marqueur.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (rappels.current.edition) rappels.current.edition.onLieu(l.id);
        else rappels.current.onLieu?.(l.id);
      });
      marqueur.addTo(groupe);
      marqueurs.push({ id: l.id, marqueur, nb, rang });
    }
    replacer();
    const map = carte.current;
    map?.on("zoomend", replacer);
    return () => {
      map?.off("zoomend", replacer);
    };
  }, [maraudes, passages, focus, edition]);

  return <div ref={conteneur} className={`w-full ${className}`} role="application" aria-label="Carte des trajets des maraudes ce soir" />;
}
