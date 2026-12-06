/**
 * Génère les icônes de l'application à partir du logo vectoriel, la maison, les mains et le cœur
 * (components/brand/Logo.tsx) : PWA, écran d'accueil iOS et favicons.
 * Usage : node scripts/generate-icons.mjs
 */
import sharp from "sharp";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(racine, "public");

// Une seule source pour les formes : le composant du logo.
const source = readFileSync(join(racine, "components/brand/Logo.tsx"), "utf8");
function trace(nom) {
  const m = source.match(new RegExp(`const ${nom} =\\s*"([^"]+)"`));
  if (!m) throw new Error(`Tracé ${nom} introuvable dans Logo.tsx`);
  return m[1];
}
const OR = "#EEBA4A";
const NUIT = "#15203B";
const COEUR = "#C9242C";
const MIROIR = "matrix(-1 0 0 1 64 0)";
const MAIN = `<path d="${trace("TRACE_DOIGTS")}"/><path d="${trace("TRACE_POUCE")}"/>`;
const FORMES = `<path d="${trace("TRACE_TOIT")}" fill="none" stroke="${OR}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g fill="${OR}"><path d="${trace("TRACE_CHEMINEE")}"/>${MAIN}<g transform="${MIROIR}">${MAIN}</g></g><path d="${trace("TRACE_COEUR")}" fill="${COEUR}"/>`;

// Cadre serré du dessin dans le repère du logo (viewBox « 4 4 56 56 »).
const MARQUE = { x: 4, y: 4, cote: 56 };

/** SVG carré 1000×1000, fond bleu nuit, le logo doré centré et occupant `echelle` de la largeur. */
function svg({ rayon = 0, echelle }) {
  const s = (1000 * echelle) / MARQUE.cote;
  const decalage = (1000 - MARQUE.cote * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
    <rect width="1000" height="1000" rx="${rayon}" fill="${NUIT}"/>
    <g transform="translate(${decalage.toFixed(1)} ${decalage.toFixed(1)}) scale(${s.toFixed(5)}) translate(${-MARQUE.x} ${-MARQUE.y})">${FORMES}</g>
  </svg>`;
}

async function png(svgTexte, taille) {
  return sharp(Buffer.from(svgTexte), { density: 300 }).resize(taille, taille).png({ compressionLevel: 9 }).toBuffer();
}

const icones = [
  // Icônes « any » : carré arrondi bleu nuit
  { nom: "icon-192.png", taille: 192, svg: svg({ rayon: 220, echelle: 0.7 }) },
  { nom: "icon-512.png", taille: 512, svg: svg({ rayon: 220, echelle: 0.7 }) },
  // Icône « maskable » : fond plein, le logo dans la zone de sécurité (cercle de 80 %)
  { nom: "icon-maskable-512.png", taille: 512, svg: svg({ echelle: 0.56 }) },
  // iOS arrondit lui-même les angles
  { nom: "apple-touch-icon.png", taille: 180, svg: svg({ echelle: 0.68 }) },
  // Favicon : carré arrondi, le logo le plus grand possible
  { nom: "favicon.png", taille: 64, svg: svg({ rayon: 200, echelle: 0.84 }) },
];

for (const { nom, taille, svg: s } of icones) {
  writeFileSync(join(publicDir, nom), await png(s, taille));
  console.log(`✓ ${nom} (${taille}×${taille})`);
}

// favicon.ico (16, 32 et 48 px, images PNG embarquées)
const tailles = [16, 32, 48];
const images = await Promise.all(tailles.map((t) => png(svg({ rayon: 200, echelle: 0.84 }), t)));
const entete = Buffer.alloc(6);
entete.writeUInt16LE(0, 0);
entete.writeUInt16LE(1, 2);
entete.writeUInt16LE(images.length, 4);
let decalage = 6 + 16 * images.length;
const repertoire = images.map((img, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(tailles[i] % 256, 0);
  e.writeUInt8(tailles[i] % 256, 1);
  e.writeUInt8(0, 2);
  e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(img.length, 8);
  e.writeUInt32LE(decalage, 12);
  decalage += img.length;
  return e;
});
writeFileSync(join(racine, "app/favicon.ico"), Buffer.concat([entete, ...repertoire, ...images]));
console.log("✓ app/favicon.ico (16, 32, 48)");
