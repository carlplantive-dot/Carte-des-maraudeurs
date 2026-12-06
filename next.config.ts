import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Anciennes adresses de « Maraude Paris »
      { source: "/maraude/:id", destination: "/action/:id", permanent: true },
      { source: "/aider/resultats", destination: "/carte", permanent: true },
      // Pages de Cœur de Paris absentes de l'appli des maraudeurs
      { source: "/horaires", destination: "/programme", permanent: false },
      { source: "/espace-maraudes", destination: "/coordination", permanent: false },
      { source: "/echanges/coordination/contacts", destination: "/coordination/contacts", permanent: false },
      { source: "/echanges/:chemin*", destination: "/coordination", permanent: false },
      { source: "/signaler", destination: "/coordination", permanent: false },
      { source: "/paroisses", destination: "/carte?couche=paroisse", permanent: false },
      { source: "/commerces", destination: "/carte?couche=commerce", permanent: false },
      { source: "/:page(evenements|noel|prieres|aider)", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      // Service Worker — jamais mis en cache, servi immédiatement
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      // En-têtes de sécurité globaux
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // La carte et le signalement peuvent demander la position ; rien d'autre.
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
        ],
      },
      // L'espace de modération n'est jamais indexé
      {
        source: "/admin",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
