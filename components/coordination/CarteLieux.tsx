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
 * carte « Orienter ») et les lieux clés. Le plus simple à lire (choix de
 * Carlito, 8 décembre 2026) : un halo vert autour de chaque lieu où une maraude
 * passe, un cercle rouge et « personne » là où personne ne passe. Qui passe se
 * lit dans la liste ou en touchant le lieu. Pas de trajet : chaque maraude
 * inscrit seulement ses lieux. En mode choix, on touche les lieux pour les cocher.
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
interface Place {
  cote: Cote;
  dx: number;
}
const COTES_CHOIX: Cote[] = ["haut", "bas", "droite", "gauche"];
const COTES_VUE: Cote[] = ["droite", "gauche", "haut", "bas"];
/** Rayon de la pastille à cocher (mode choix). */
const RAYON = 11;
/** La zone qu'on touche autour d'un lieu (mode vue), et le halo qui l'entoure, en pixels à tous les zooms. */
const CIBLE = 34;
const R_HALO = 17;
const VERT = "#2E9E5B";
const VERT_FONCE = "#0F6B3A";
const ROUGE = "#C4291C";
/** Écart entre le centre du lieu et son nom. */
const ECART_CHOIX = RAYON + 5;
const ECART_VUE = 9;
/** Au-dessus ou au-dessous, le nom s'écrit hors du halo. */
const ECART_VUE_VERTICAL = R_HALO + 1;

const echapper = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Le nom d'un lieu, posé autour d'une boîte de côté `taille` centrée sur le lieu, à `ecart` de son bord.
 * Au-dessus ou au-dessous, il peut glisser de `dx` pixels pour ne pas sortir de la carte.
 */
function etiquette(texte: string, couleur: string, { cote, dx }: Place, taille: number, ecart: number, ecartVertical = ecart) {
  const bord = taille / 2 + ecart;
  const bordV = taille / 2 + ecartVertical;
  const place = {
    haut: `left:50%;bottom:${bordV}px;transform:translateX(calc(-50% + ${dx}px))`,
    bas: `left:50%;top:${bordV}px;transform:translateX(calc(-50% + ${dx}px))`,
    droite: `left:${bord + 1}px;top:50%;transform:translateY(-50%)`,
    gauche: `right:${bord + 1}px;top:50%;transform:translateY(-50%)`,
  }[cote];
  return `<span style="position:absolute;pointer-events:none;${place};white-space:nowrap;font:700 12.5px/1 var(--font-sans, system-ui);color:${couleur};text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 2px #fff">${echapper(texte)}</span>`;
}

/** Le texte d'un lieu : son nom court, et « personne » là où aucune maraude ne passe. */
const texteLieu = (id: string, nb: number, choix: boolean) => `${LIEU[id].court}${!choix && nb === 0 ? " · personne" : ""}`;

/** Mode choix : une pastille à cocher. */
function iconeChoix(id: string, pris: boolean, cote: Place | null): L.DivIcon {
  const d = RAYON * 2;
  const rond = pris
    ? `<span style="display:flex;width:${d}px;height:${d}px;align-items:center;justify-content:center;border-radius:50%;background:#15203B;border:2.5px solid #fff;box-shadow:0 1px 4px rgb(0 0 0/.35)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#EEBA4A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>`
    : `<span style="display:block;width:${d}px;height:${d}px;border-radius:50%;background:#fff;border:2.5px solid #15203B;box-shadow:0 1px 3px rgb(0 0 0/.25)"></span>`;
  return L.divIcon({
    html: `<span style="position:relative;display:block;width:${d}px;height:${d}px">${rond}${cote ? etiquette(texteLieu(id, 0, true), pris ? "#15203B" : "#4B5263", cote, d, ECART_CHOIX - RAYON) : ""}</span>`,
    className: "marqueur-cdp",
    iconSize: [d, d],
    iconAnchor: [RAYON, RAYON],
  });
}

/** Mode vue : un point vert foncé (une maraude passe) ou rouge (personne), dans une zone assez grande pour le doigt. */
function iconeVue(id: string, nb: number, pale: boolean, cote: Place | null): L.DivIcon {
  const couvert = nb > 0;
  const point = couvert
    ? `<span style="position:absolute;left:${CIBLE / 2 - 5}px;top:${CIBLE / 2 - 5}px;width:10px;height:10px;border-radius:50%;background:${VERT_FONCE};box-shadow:0 0 0 2px #fff"></span>`
    : `<span style="position:absolute;left:${CIBLE / 2 - 5.5}px;top:${CIBLE / 2 - 5.5}px;width:11px;height:11px;border-radius:50%;background:${ROUGE};box-shadow:0 0 0 2px #fff"></span>`;
  return L.divIcon({
    html: `<span style="position:relative;display:block;width:${CIBLE}px;height:${CIBLE}px;opacity:${pale ? 0.35 : 1}">${point}${cote ? etiquette(texteLieu(id, nb, false), couvert ? "#15203B" : "#B4232B", cote, CIBLE, couvert ? ECART_VUE - 1 : ECART_VUE_VERTICAL - 1, ECART_VUE_VERTICAL) : ""}</span>`,
    className: "marqueur-cdp",
    iconSize: [CIBLE, CIBLE],
    iconAnchor: [CIBLE / 2, CIBLE / 2],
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
function placerEtiquettes(
  map: L.Map,
  lieux: { id: string; texte: string; priorite: number; large?: boolean }[],
  { r, ecart: ecartNormal, ecartVertical = ecartNormal, cotes, reserve }: { r: number; ecart: number; ecartVertical?: number; cotes: Cote[]; reserve: Boite[] },
): Map<string, Place | null> {
  const points = new Map(lieux.map((l) => [l.id, map.latLngToContainerPoint(position(l.id))]));
  const largeur = map.getSize().x;
  const prises: Boite[] = [...points.values()].map((p) => ({ x1: p.x - r, y1: p.y - r, x2: p.x + r, y2: p.y + r })).concat(reserve);
  const resultat = new Map<string, Place | null>();
  for (const l of [...lieux].sort((a, b) => b.priorite - a.priorite)) {
    const p = points.get(l.id)!;
    const w = l.texte.length * 7 + 4;
    const h = 15;
    // « Personne » : le nom s'écrit hors du cercle rouge, même à côté.
    const ecart = l.large ? ecartVertical : ecartNormal;
    const boites: Record<Cote, Boite> = {
      haut: { x1: p.x - w / 2, y1: p.y - ecartVertical - h, x2: p.x + w / 2, y2: p.y - ecartVertical },
      bas: { x1: p.x - w / 2, y1: p.y + ecartVertical, x2: p.x + w / 2, y2: p.y + ecartVertical + h },
      droite: { x1: p.x + ecart + 1, y1: p.y - h / 2, x2: p.x + ecart + 1 + w, y2: p.y + h / 2 },
      gauche: { x1: p.x - ecart - 1 - w, y1: p.y - h / 2, x2: p.x - ecart - 1, y2: p.y + h / 2 },
    };
    // Au-dessus ou au-dessous, le nom glisse pour rester dans la carte.
    const decalage: Record<Cote, number> = { haut: 0, bas: 0, droite: 0, gauche: 0 };
    for (const c of ["haut", "bas"] as const) {
      const b = boites[c];
      const dx = b.x1 < 4 ? 4 - b.x1 : b.x2 > largeur - 4 ? largeur - 4 - b.x2 : 0;
      decalage[c] = dx;
      boites[c] = { ...b, x1: b.x1 + dx, x2: b.x2 + dx };
    }
    const cote = cotes.find((c) => boites[c].x1 >= 2 && boites[c].x2 <= largeur - 2 && !prises.some((b) => chevauche(b, boites[c]))) ?? null;
    if (cote) prises.push(boites[cote]);
    resultat.set(l.id, cote ? { cote, dx: decalage[cote] } : null);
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

/** La légende posée en haut à gauche de la carte (mode vue) : les noms ne s'écrivent pas dessous. */
const LEGENDE: Boite = { x1: 0, y1: 0, x2: 250, y2: 40 };

export default function CarteLieux({ maraudes, passages, focus, onLieu, choix, className = "h-[46svh]" }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const calque = useRef<L.LayerGroup | null>(null);
  const halos = useRef<{ vif: L.Renderer; pale: L.Renderer } | null>(null);
  const rappels = useRef({ onLieu, choix });
  const modeChoix = useRef(!!choix);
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
    // En mode vue, un peu de place en haut pour la légende.
    map.fitBounds(limites, modeChoix.current ? { padding: [30, 26] } : { paddingTopLeft: [26, 46], paddingBottomRight: [26, 26] });
    // Les halos verts : chacun sur un calque transparent, pour qu'ils se fondent en une seule tache sans foncer là où ils se touchent.
    const calqueHalo = (nom: string, opacite: number) => {
      const pane = map.createPane(nom);
      pane.style.opacity = String(opacite);
      pane.style.zIndex = "390";
      return L.svg({ pane: nom });
    };
    halos.current = { vif: calqueHalo("halos-vifs", 0.32), pale: calqueHalo("halos-pales", 0.1) };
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
      halos.current = null;
    };
  }, []);

  // Les lieux : redessinés à chaque changement, noms replacés à chaque zoom.
  useEffect(() => {
    const groupe = calque.current;
    const map = carte.current;
    const rendus = halos.current;
    if (!groupe || !map || !rendus) return;
    groupe.clearLayers();
    const lieux = LIEUX_CLES.map((l, i) => {
      const nb = (passages[l.id] ?? []).length;
      const pris = !!choix?.lieux.includes(l.id);
      const pale = !choix && !!focus && !(passages[l.id] ?? []).some((m) => m.id === focus);
      // D'abord les lieux cochés, ou ceux où personne ne passe ; puis l'ordre de la liste.
      const priorite = (choix ? (pris ? 100 : 0) : nb === 0 ? 100 : 0) + (pale ? -50 : 0) - i;
      return { l, nb, pris, pale, priorite, texte: texteLieu(l.id, nb, !!choix) };
    });
    if (!choix) {
      for (const { l, nb, pale } of lieux) {
        const pane = pale ? "halos-pales" : "halos-vifs";
        const renderer = pale ? rendus.pale : rendus.vif;
        if (nb > 0) {
          L.circleMarker([l.lat, l.lng], { radius: R_HALO, renderer, pane, stroke: false, fillColor: VERT, fillOpacity: 1, interactive: false }).addTo(groupe);
        } else {
          L.circleMarker([l.lat, l.lng], {
            radius: R_HALO,
            color: ROUGE,
            weight: 2.5,
            dashArray: "4 4",
            opacity: pale ? 0.35 : 1,
            fillColor: ROUGE,
            fillOpacity: pale ? 0.04 : 0.12,
            interactive: false,
          }).addTo(groupe);
        }
      }
    }
    const icone = (x: (typeof lieux)[number], cote: Place | null) => (choix ? iconeChoix(x.l.id, x.pris, cote) : iconeVue(x.l.id, x.nb, x.pale, cote));
    const marqueurs = lieux.map((x) => {
      const marqueur = L.marker([x.l.lat, x.l.lng], {
        icon: icone(x, null),
        title: x.l.nom,
        alt: x.l.nom,
        zIndexOffset: x.pale ? 0 : 500,
      });
      marqueur.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (rappels.current.choix) rappels.current.choix.onLieu(x.l.id);
        else rappels.current.onLieu?.(x.l.id);
      });
      marqueur.addTo(groupe);
      return { marqueur, x };
    });
    const replacer = () => {
      const cotes = placerEtiquettes(
        map,
        lieux.map(({ l, nb, texte, priorite }) => ({ id: l.id, texte, priorite, large: !choix && nb === 0 })),
        choix
          ? { r: RAYON + 2, ecart: ECART_CHOIX - 1, cotes: COTES_CHOIX, reserve: [] }
          : { r: 7, ecart: ECART_VUE, ecartVertical: ECART_VUE_VERTICAL, cotes: COTES_VUE, reserve: [LEGENDE] },
      );
      for (const m of marqueurs) m.marqueur.setIcon(icone(m.x, cotes.get(m.x.l.id) ?? null));
    };
    replacer();
    map.on("zoomend", replacer);
    return () => {
      map.off("zoomend", replacer);
    };
  }, [maraudes, passages, focus, choix]);

  return (
    <div className={`relative w-full ${className}`}>
      <div ref={conteneur} className="absolute inset-0" role="application" aria-label="Carte des lieux couverts par les maraudes ce soir" />
      {!choix && (
        <p className="pointer-events-none absolute left-2 top-2 z-[1000] flex items-center gap-3 rounded-xl bg-white/95 px-2.5 py-1.5 text-[12.5px] font-bold text-nuit shadow-[0_1px_4px_rgb(0_0_0/0.15)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#2E9E5B]/45" aria-hidden />
            Une maraude passe
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B4232B]">
            <span className="h-3 w-3 rounded-full border-2 border-dashed border-[#C4291C] bg-[#C4291C]/10" aria-hidden />
            Personne
          </span>
        </p>
      )}
    </div>
  );
}
