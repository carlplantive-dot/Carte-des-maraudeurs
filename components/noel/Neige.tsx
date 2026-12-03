/** Flocons qui tombent doucement (désactivés si l'utilisateur réduit les animations). */
const FLOCONS = Array.from({ length: 30 }, (_, i) => ({
  gauche: (i * 37 + 11) % 100,
  taille: 2 + ((i * 7) % 4),
  duree: 9 + ((i * 5) % 10),
  delai: -((i * 13) % 19),
  opacite: 0.3 + ((i * 11) % 6) / 10,
}));

export default function Neige({ nombre = 30 }: { nombre?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLOCONS.slice(0, nombre).map((f, i) => (
        <span
          key={i}
          className="flocon"
          style={{
            left: `${f.gauche}%`,
            width: f.taille,
            height: f.taille,
            animationDuration: `${f.duree}s`,
            animationDelay: `${f.delai}s`,
            opacity: f.opacite,
          }}
        />
      ))}
    </div>
  );
}
