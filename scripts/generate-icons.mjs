/**
 * Génère les icônes de l'application à partir du logo vectoriel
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
const FORMES = [
  `<path d="${trace("TOIT_ET_MAINS")}" fill="#EEBA4A"/>`,
  `<path d="${trace("REFLETS")}" fill="#FEE74B"/>`,
  `<path d="${trace("COEUR")}" fill="#C9242C"/>`,
].join("");

const CREME = "#FFFAF2";
// Boîte de la marque dans le repère d'origine (voir LogoMarque).
const MARQUE = { x: 396, y: 592, l: 1218, h: 1160 };

/** SVG carré 1000×1000 avec la marque centrée, occupant `echelle` de la largeur. */
function svg({ fond, rayon = 0, echelle }) {
  const s = (1000 * echelle) / MARQUE.l;
  const x = (1000 - MARQUE.l * s) / 2;
  const y = (1000 - MARQUE.h * s) / 2 + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
    ${fond ? `<rect width="1000" height="1000" rx="${rayon}" fill="${fond}"/>` : ""}
    <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(5)}) translate(${-MARQUE.x} ${-MARQUE.y})">${FORMES}</g>
  </svg>`;
}

async function png(svgTexte, taille) {
  return sharp(Buffer.from(svgTexte), { density: 300 }).resize(taille, taille).png({ compressionLevel: 9 }).toBuffer();
}

const icones = [
  // Icônes « any » : carré arrondi crème
  { nom: "icon-192.png", taille: 192, svg: svg({ fond: CREME, rayon: 220, echelle: 0.74 }) },
  { nom: "icon-512.png", taille: 512, svg: svg({ fond: CREME, rayon: 220, echelle: 0.74 }) },
  // Icône « maskable » : fond plein, marque dans la zone de sécurité (cercle de 80 %)
  { nom: "icon-maskable-512.png", taille: 512, svg: svg({ fond: CREME, echelle: 0.58 }) },
  // iOS arrondit lui-même les angles
  { nom: "apple-touch-icon.png", taille: 180, svg: svg({ fond: CREME, echelle: 0.72 }) },
  // Favicon : fond transparent, marque la plus grande possible
  { nom: "favicon.png", taille: 64, svg: svg({ echelle: 0.98 }) },
];

for (const { nom, taille, svg: s } of icones) {
  writeFileSync(join(publicDir, nom), await png(s, taille));
  console.log(`✓ ${nom} (${taille}×${taille})`);
}

// favicon.ico (16, 32 et 48 px, images PNG embarquées)
const tailles = [16, 32, 48];
const images = await Promise.all(tailles.map((t) => png(svg({ echelle: 0.98 }), t)));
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
