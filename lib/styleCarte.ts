import type { StyleSpecification } from "maplibre-gl";

/**
 * Le fond de carte « crème » de Cœur de Paris, aux couleurs de l'application :
 * îlots sable, rues blanches, grands axes dorés, Seine bleu doux, jardins sauge.
 * Tuiles vectorielles OpenFreeMap (gratuites, sans clé), données OpenStreetMap.
 */
const C = {
  fond: "#FBF4E8",
  ilot: "#F3EADB",
  bati: "#EEE2CF",
  batiBord: "#E3D4BC",
  rue: "#FFFFFF",
  rueBord: "#EADFCB",
  axe: "#FFF1D2",
  axeBord: "#E6CD98",
  eau: "#CFDDE6",
  jardin: "#DDE6CF",
  rail: "#DCCDB6",
  texte: "#8A7F74",
  texteFort: "#5F544D",
  texteEau: "#5E7F95",
};

const NOM = ["coalesce", ["get", "name:fr"], ["get", "name"]] as unknown as string;
const POLICE = ["Noto Sans Regular"];
const POLICE_ITALIQUE = ["Noto Sans Italic"];

/** Largeur d'une rue selon le zoom (en pixels). */
const largeur = (z14: number, z18: number) => ["interpolate", ["exponential", 1.6], ["zoom"], 12, z14 * 0.35, 14, z14, 18, z18] as unknown as number;

const AXES = ["motorway", "trunk", "primary", "secondary"];
const RUES = ["tertiary", "minor", "service"];

export const STYLE_CARTE_CREME: StyleSpecification = {
  version: 8,
  name: "Cœur de Paris · crème",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution:
        '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    },
  },
  layers: [
    { id: "fond", type: "background", paint: { "background-color": C.fond } },
    {
      id: "quartiers",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["residential", "commercial", "retail", "suburb", "neighbourhood"]]],
      paint: { "fill-color": C.ilot },
    },
    {
      id: "jardins",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "fill-color": C.jardin },
    },
    {
      id: "verdure",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      filter: ["in", ["get", "class"], ["literal", ["grass", "wood"]]],
      paint: { "fill-color": C.jardin, "fill-opacity": 0.9 },
    },
    {
      id: "eau",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-color": C.eau },
    },
    {
      id: "cours-eau",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      paint: { "line-color": C.eau, "line-width": 2 },
    },
    {
      id: "bati",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 14,
      paint: { "fill-color": C.bati, "fill-outline-color": C.batiBord, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 1] },
    },
    {
      id: "chemins",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["path", "track"]]],
      minzoom: 15,
      paint: { "line-color": C.rue, "line-width": largeur(1, 3), "line-dasharray": [2, 1] },
    },
    {
      id: "rues-bord",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", RUES]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.rueBord, "line-width": largeur(4, 20) },
    },
    {
      id: "axes-bord",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", AXES]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.axeBord, "line-width": largeur(7, 30) },
    },
    {
      id: "rues",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", RUES]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.rue, "line-width": largeur(2.6, 17) },
    },
    {
      id: "axes",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", AXES]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.axe, "line-width": largeur(5, 26) },
    },
    {
      id: "rail",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["all", ["==", ["get", "class"], "rail"], ["!=", ["get", "brunnel"], "tunnel"]],
      paint: { "line-color": C.rail, "line-width": 1.5 },
    },
    {
      id: "nom-eau",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "water_name",
      layout: { "text-field": NOM, "text-font": POLICE_ITALIQUE, "text-size": 14, "symbol-placement": "line", "text-letter-spacing": 0.2 },
      paint: { "text-color": C.texteEau, "text-halo-color": C.eau, "text-halo-width": 1 },
    },
    {
      id: "nom-rues",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 15,
      layout: {
        "text-field": NOM,
        "text-font": POLICE,
        "text-size": ["interpolate", ["linear"], ["zoom"], 15, 10.5, 18, 13],
        "symbol-placement": "line",
        "text-max-angle": 30,
      },
      paint: { "text-color": C.texte, "text-halo-color": C.rue, "text-halo-width": 1.4 },
    },
    {
      id: "nom-quartiers",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      filter: ["in", ["get", "class"], ["literal", ["suburb", "quarter", "neighbourhood"]]],
      layout: {
        "text-field": NOM,
        "text-font": POLICE,
        "text-size": 12,
        "text-transform": "uppercase",
        "text-letter-spacing": 0.12,
        "text-max-width": 8,
      },
      paint: { "text-color": C.texteFort, "text-halo-color": C.fond, "text-halo-width": 1.6, "text-opacity": 0.75 },
    },
  ],
};

/** Le navigateur sait-il afficher une carte vectorielle (WebGL) ? */
export function webglDisponible(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
