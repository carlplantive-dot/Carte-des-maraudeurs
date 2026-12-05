import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Plus_Jakarta_Sans, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/layout/Navigation";
import PiedDePage from "@/components/layout/PiedDePage";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import InstallPrompt from "@/components/InstallPrompt";

// Identité « Veille de nuit » : titres en Plus Jakarta Sans, texte en Source Sans 3.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["700", "800"],
  display: "swap",
});

// La formule de l'accueil, choisie par Carlito le 2026-12-05.
const serifFormule = DM_Serif_Display({
  subsets: ["latin"],
  variable: "--font-serif-formule",
  weight: "400",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
  display: "swap",
});

const urlDuSite =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const DESCRIPTION =
  "Sous les pierres du vieux Paris bat un cœur fraternel. Ensemble, veillons sur ceux qui vivent dans nos rues : maraudes, repas, accueils, commerces solidaires, paroisses et voisins du Châtelet et des alentours, réunis en un seul lieu.";

export const metadata: Metadata = {
  metadataBase: new URL(urlDuSite),
  title: {
    default: "Cœur de Paris — Solidarité au Châtelet et alentours",
    template: "%s · Cœur de Paris",
  },
  description: DESCRIPTION,
  applicationName: "Cœur de Paris",
  appleWebApp: {
    capable: true,
    // La barre du haut est bleu nuit : le texte de la barre d'état passe en blanc.
    statusBarStyle: "black-translucent",
    title: "Cœur de Paris",
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Cœur de Paris",
    description: DESCRIPTION,
    locale: "fr_FR",
    type: "website",
    siteName: "Cœur de Paris",
  },
  // L'image de partage vient de app/opengraph-image.png (scripts/generate-og-image.mjs).
  twitter: {
    card: "summary_large_image",
    title: "Cœur de Paris",
    description: DESCRIPTION,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#15203B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${serifFormule.variable} ${sourceSans.variable} antialiased`}>
      <head>
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" href="/favicon.png" />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#contenu"
          className="sr-only z-[2000] rounded-full bg-encre px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Aller au contenu
        </a>
        <Navigation />
        <main id="contenu" className="pb-barre flex flex-1 flex-col">
          {children}
        </main>
        <PiedDePage />
        <ServiceWorkerRegistration />
        <InstallPrompt />
      </body>
    </html>
  );
}
