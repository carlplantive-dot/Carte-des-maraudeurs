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

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&family=Source+Sans+3:wght@600;700&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden; position: relative;
    background: #fffaf2; color: #39302e; font-family: "Source Sans 3", sans-serif;
  }
  .halo {
    position: absolute; inset: 0;
    background:
      radial-gradient(42% 60% at 24% 46%, #fbe9c2, transparent 72%),
      radial-gradient(38% 50% at 92% 100%, #fcebea, transparent 70%);
  }
  .contenu { position: relative; display: flex; align-items: center; gap: 64px; height: 100%; padding: 0 84px 0 76px; }
  svg { flex-shrink: 0; }
  .surtitre { font-weight: 700; font-size: 21px; letter-spacing: 0.2em; text-transform: uppercase; color: #94650c; }
  h1 { margin-top: 14px; font-family: "Fraunces", serif; font-weight: 600; font-size: 92px; line-height: 1; letter-spacing: -0.02em; }
  .formule { margin-top: 26px; font-family: "Fraunces", serif; font-weight: 600; font-size: 40px; line-height: 1.18; letter-spacing: -0.01em; }
  .formule em { font-style: italic; font-weight: 500; color: #c9242c; white-space: nowrap; }
  .liste { margin-top: 30px; font-weight: 600; font-size: 22px; color: #6d5f58; }
  .bande { position: absolute; left: 0; right: 0; bottom: 0; height: 12px; background: linear-gradient(90deg, #eeba4a, #c9242c); }
</style>
</head>
<body>
  <div class="halo"></div>
  <div class="contenu">
    <svg viewBox="396 592 1218 1160" width="372" height="354" aria-hidden="true">
      <path d="${trace("TOIT_ET_MAINS")}" fill="#EEBA4A"/>
      <path d="${trace("REFLETS")}" fill="#FEE74B"/>
      <path d="${trace("COEUR")}" fill="#C9242C"/>
    </svg>
    <div>
      <p class="surtitre">Solidarité · Châtelet &amp; alentours</p>
      <h1>Cœur de Paris</h1>
      <p class="formule">Des portes ouvertes,<br>des mains tendues,<br><em>des cœurs qui veillent.</em></p>
      <p class="liste">Maraudes · repas · commerces · paroisses · prières</p>
    </div>
  </div>
  <div class="bande"></div>
</body>
</html>`;

const navigateur = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await Promise.all([
    document.fonts.load('600 92px "Fraunces"'),
    document.fonts.load('italic 500 40px "Fraunces"'),
    document.fonts.load('700 21px "Source Sans 3"'),
  ]);
  await document.fonts.ready;
});
const sortie = join(racine, "app/opengraph-image.png");
await page.screenshot({ path: sortie, type: "png" });
copyFileSync(sortie, join(racine, "app/twitter-image.png"));
await navigateur.close();
console.log("✓ app/opengraph-image.png et app/twitter-image.png (1200 × 630)");
