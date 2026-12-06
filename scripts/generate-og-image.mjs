/**
 * Génère l'image d'aperçu affichée quand on partage un lien du site
 * (WhatsApp, SMS, réseaux sociaux) : app/opengraph-image.png et
 * app/twitter-image.png, en 1200 × 630.
 *
 * Usage : node scripts/generate-og-image.mjs
 * (si Chromium n'est pas installé : npx playwright install chromium ;
 * pour utiliser un autre Chrome : CHROMIUM_PATH=/chemin/vers/chrome node scripts/generate-og-image.mjs)
 */
import { chromium } from "@playwright/test";
import { copyFileSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");

// Une seule source pour les formes : le composant du logo.
const source = readFileSync(join(racine, "components/brand/Logo.tsx"), "utf8");
function trace(nom) {
  const m = source.match(new RegExp(`const ${nom} =\\s*"([^"]+)"`));
  if (!m) throw new Error(`Tracé ${nom} introuvable dans Logo.tsx`);
  return m[1];
}

const MAIN = `<path d="${trace("TRACE_DOIGTS")}"/><path d="${trace("TRACE_POUCE")}"/>`;

// Les toits du quartier (tour Saint-Jacques, Notre-Dame, fenêtres allumées), comme en bas de l'accueil.
const TOITS = `<g fill="#0B1428"><polygon points="0,70 0,40 8,32 56,32 64,40 64,70"/><rect x="14" y="23" width="6" height="10"/><rect x="44" y="25" width="5" height="8"/><rect x="72" y="12" width="18" height="58"/><rect x="72" y="6" width="3" height="7"/><rect x="87" y="6" width="3" height="7"/><rect x="79.5" y="2" width="3" height="11"/><polygon points="92,70 92,36 100,28 162,28 170,36 170,70"/><rect x="108" y="19" width="6" height="10"/><rect x="140" y="21" width="7" height="8"/><polygon points="170,70 170,46 176,40 208,40 214,46 214,70"/><rect x="190" y="33" width="5" height="8"/><polygon points="214,70 214,34 222,26 272,26 280,34 280,70"/><rect x="228" y="17" width="6" height="10"/><rect x="258" y="19" width="6" height="8"/><rect x="287" y="14" width="19" height="56"/><rect x="318" y="14" width="19" height="56"/><rect x="306" y="30" width="12" height="40"/><polygon points="309.5,30 312,8 314.5,30"/><polygon points="337,70 337,38 345,30 390,30 390,70"/><rect x="356" y="21" width="6" height="10"/></g><g fill="#F3C862"><rect x="16" y="46" width="5" height="7" opacity="0.9"/><rect x="40" y="56" width="5" height="7" opacity="0.7"/><rect x="104" y="42" width="5" height="7" opacity="0.85"/><rect x="146" y="54" width="5" height="7" opacity="0.9"/><rect x="190" y="52" width="5" height="7" opacity="0.6"/><rect x="228" y="40" width="5" height="7" opacity="0.9"/><rect x="262" y="54" width="5" height="7" opacity="0.75"/><rect x="294" y="30" width="5" height="9" rx="2.5" opacity="0.55"/><rect x="325" y="30" width="5" height="9" rx="2.5" opacity="0.55"/><rect x="350" y="44" width="5" height="7" opacity="0.85"/><rect x="372" y="56" width="5" height="7" opacity="0.7"/></g>`;

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&family=Source+Sans+3:wght@600;700&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden; position: relative;
    background: #15203b; color: #ffffff; font-family: "Source Sans 3", sans-serif;
  }
  .contenu { position: relative; display: flex; align-items: center; gap: 60px; height: 500px; padding: 0 80px 0 84px; }
  .marque { flex-shrink: 0; }
  .surtitre { font-weight: 700; font-size: 21px; letter-spacing: 0.18em; text-transform: uppercase; color: #f3c862; }
  h1 { margin-top: 14px; font-family: "Plus Jakarta Sans", sans-serif; font-weight: 800; font-size: 68px; line-height: 1; letter-spacing: -0.025em; }
  .formule { margin-top: 22px; font-family: "Plus Jakarta Sans", sans-serif; font-weight: 800; font-size: 32px; line-height: 1.15; letter-spacing: -0.02em; }
  .formule span { color: #f3c862; }
  .envoi { margin-top: 18px; font-weight: 600; font-size: 25px; color: #c9cfdd; }
  .toits { position: absolute; left: 0; right: 0; bottom: 0; display: flex; }
  .toits svg { display: block; width: 600px; height: 108px; }
</style>
</head>
<body>
  <div class="contenu">
    <svg class="marque" viewBox="4 4 56 56" width="290" height="290" aria-hidden="true">
      <path d="${trace("TRACE_TOIT")}" fill="none" stroke="#EEBA4A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#EEBA4A"><path d="${trace("TRACE_CHEMINEE")}"/>${MAIN}<g transform="matrix(-1 0 0 1 64 0)">${MAIN}</g></g>
      <path d="${trace("TRACE_COEUR")}" fill="#C9242C"/>
    </svg>
    <div>
      <p class="surtitre">Châtelet · Les Halles · Le Marais · Les îles</p>
      <h1>Veille Paris Centre</h1>
      <p class="formule">Trouver une aide pour orienter,<br><span>coordonner les maraudes du quartier.</span></p>
      <p class="envoi">De Châtelet à Notre-Dame, veillons ensemble<br>sur ceux qui vivent dans nos rues.</p>
    </div>
  </div>
  <div class="toits">
    <svg viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">${TOITS}</svg>
    <svg viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">${TOITS}</svg>
  </div>
</body>
</html>`;

const navigateur = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await Promise.all([
    document.fonts.load('800 68px "Plus Jakarta Sans"'),
    document.fonts.load('700 21px "Source Sans 3"'),
    document.fonts.load('600 25px "Source Sans 3"'),
  ]);
  await document.fonts.ready;
});
const sortie = join(racine, "app/opengraph-image.png");
await page.screenshot({ path: sortie, type: "png" });
copyFileSync(sortie, join(racine, "app/twitter-image.png"));
await navigateur.close();
console.log("✓ app/opengraph-image.png et app/twitter-image.png (1200 × 630)");
