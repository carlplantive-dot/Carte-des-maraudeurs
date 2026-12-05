import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cœur de Paris",
    short_name: "Cœur de Paris",
    description:
      "Au cœur de Paris, des portes ouvertes, des mains tendues, des cœurs qui veillent : la carte des maraudes, repas, accueils, commerces solidaires et paroisses du Châtelet et des alentours.",
    id: "/",
    start_url: "/",
    scope: "/",
    // Toucher l'icône de l'appli ramène toujours à l'accueil, même si une page était restée ouverte.
    launch_handler: { client_mode: ["navigate-existing", "auto"] },
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFAF2",
    theme_color: "#FFFAF2",
    categories: ["social", "lifestyle", "navigation"],
    lang: "fr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Coordination solidaire", url: "/coordination" },
      { name: "Signaler un besoin", url: "/signaler" },
      { name: "La carte", url: "/carte" },
      { name: "J'ai besoin d'aide", url: "/aide" },
    ],
  };
}
