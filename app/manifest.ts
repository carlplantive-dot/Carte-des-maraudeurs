import type { MetadataRoute } from "next";
import { NOM_APPLI, NOM_COURT } from "@/lib/marque";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NOM_APPLI,
    short_name: NOM_COURT,
    description:
      "L’appli des maraudeurs du cœur de Paris : orienter vers la bonne aide, le programme des maraudes et la coordination des équipes.",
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
      { name: "Orienter vers une aide", url: "/aide" },
      { name: "Programme des maraudes", url: "/programme" },
      { name: "Coordination", url: "/coordination" },
      { name: "La carte", url: "/carte" },
    ],
  };
}
