import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/layout/Navigation";
import PiedDePage from "@/components/layout/PiedDePage";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import InstallPrompt from "@/components/InstallPrompt";
import { NOM_APPLI, NOM_COURT } from "@/lib/marque";

// Identité « Veille de nuit » : titres en Plus Jakarta Sans, texte en Source Sans 3.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["700", "800"],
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
  "L’appli des maraudeurs du cœur de Paris : trouver une aide pour orienter une personne, le programme des maraudes de la semaine et la coordination des équipes, de Châtelet à Notre-Dame.";

export const metadata: Metadata = {
  metadataBase: new URL(urlDuSite),
  title: {
    default: `${NOM_APPLI} — Orienter et se coordonner, de Châtelet à Notre-Dame`,
    template: `%s · ${NOM_APPLI}`,
  },
  description: DESCRIPTION,
  applicationName: NOM_APPLI,
  appleWebApp: {
    capable: true,
    // La barre du haut est bleu nuit : le texte de la barre d'état passe en blanc.
    statusBarStyle: "black-translucent",
    title: NOM_COURT,
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: NOM_APPLI,
    description: DESCRIPTION,
    locale: "fr_FR",
    type: "website",
    siteName: NOM_APPLI,
  },
  // L'image de partage vient de app/opengraph-image.png (scripts/generate-og-image.mjs).
  twitter: {
    card: "summary_large_image",
    title: NOM_APPLI,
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
    <html lang="fr" className={`${jakarta.variable} ${sourceSans.variable} antialiased`}>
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
