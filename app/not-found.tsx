import Link from "next/link";
import { LogoMarque } from "@/components/brand/Logo";
import { BOUTON_CONTOUR, BOUTON_COEUR } from "@/lib/styles";

export default function PageIntrouvable() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <LogoMarque className="h-24 w-auto" battement />
      <h1 className="mt-6 font-display text-4xl font-semibold">Cette page s’est égarée</h1>
      <p className="mt-3 max-w-md text-encre-douce">
        Elle a peut-être changé d’adresse. Le cœur de Paris, lui, n’a pas bougé.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={BOUTON_COEUR}>
          Revenir à l’accueil
        </Link>
        <Link href="/carte" className={BOUTON_CONTOUR}>
          Ouvrir la carte
        </Link>
      </div>
    </div>
  );
}
