/**
 * Les toits du quartier : tour Saint-Jacques, Notre-Dame et fenêtres allumées.
 * Posés en bas du haut de l'accueil et au-dessus du pied de page ; le motif
 * (390 × 70) se répète sur toute la largeur de l'écran.
 */

const FORMES =
  "<polygon points='0,70 0,40 8,32 56,32 64,40 64,70'/><rect x='14' y='23' width='6' height='10'/><rect x='44' y='25' width='5' height='8'/>" +
  "<rect x='72' y='12' width='18' height='58'/><rect x='72' y='6' width='3' height='7'/><rect x='87' y='6' width='3' height='7'/><rect x='79.5' y='2' width='3' height='11'/>" +
  "<polygon points='92,70 92,36 100,28 162,28 170,36 170,70'/><rect x='108' y='19' width='6' height='10'/><rect x='140' y='21' width='7' height='8'/>" +
  "<polygon points='170,70 170,46 176,40 208,40 214,46 214,70'/><rect x='190' y='33' width='5' height='8'/>" +
  "<polygon points='214,70 214,34 222,26 272,26 280,34 280,70'/><rect x='228' y='17' width='6' height='10'/><rect x='258' y='19' width='6' height='8'/>" +
  "<rect x='287' y='14' width='19' height='56'/><rect x='318' y='14' width='19' height='56'/><rect x='306' y='30' width='12' height='40'/><polygon points='309.5,30 312,8 314.5,30'/>" +
  "<polygon points='337,70 337,38 345,30 390,30 390,70'/><rect x='356' y='21' width='6' height='10'/>";

const FENETRES =
  "<rect x='16' y='46' width='5' height='7' opacity='0.9'/><rect x='40' y='56' width='5' height='7' opacity='0.7'/>" +
  "<rect x='104' y='42' width='5' height='7' opacity='0.85'/><rect x='146' y='54' width='5' height='7' opacity='0.9'/>" +
  "<rect x='190' y='52' width='5' height='7' opacity='0.6'/>" +
  "<rect x='228' y='40' width='5' height='7' opacity='0.9'/><rect x='262' y='54' width='5' height='7' opacity='0.75'/>" +
  "<rect x='294' y='30' width='5' height='9' rx='2.5' opacity='0.55'/><rect x='325' y='30' width='5' height='9' rx='2.5' opacity='0.55'/>" +
  "<rect x='350' y='44' width='5' height='7' opacity='0.85'/><rect x='372' y='56' width='5' height='7' opacity='0.7'/>";

function motif(couleur: string, fenetres: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 390 70' width='390' height='70'><g fill='${couleur}'>${FORMES}</g><g fill='${fenetres}'>${FENETRES}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * `couleur` : les toits en bleu nuit sur le crème (pied de page), ou en crème
 * sous la nuit (haut de l'accueil : la ville éclairée, qui se fond dans la page).
 * `fenetres` : allumées en or sur les toits sombres, discrètes sur les toits clairs.
 */
export default function Toits({ couleur = "#0B1428", fenetres = "#F3C862", className = "" }: { couleur?: string; fenetres?: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={`h-[70px] w-full bg-repeat-x ${className}`}
      style={{ backgroundImage: motif(couleur, fenetres), backgroundSize: "390px 70px", backgroundPosition: "center bottom" }}
    />
  );
}
