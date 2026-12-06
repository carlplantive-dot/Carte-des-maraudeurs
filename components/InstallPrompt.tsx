"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Share, X } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";
import { NOM_APPLI } from "@/lib/marque";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const CLE = "cdp-installation-refusee";

/** Propose d'installer l'application (Android/Chrome) ou explique comment faire (iPhone). */
export default function InstallPrompt() {
  const chemin = usePathname() ?? "/";
  const [invite, setInvite] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [masque, setMasque] = useState(true);

  useEffect(() => {
    const dejaInstallee = window.matchMedia("(display-mode: standalone)").matches;
    let refusee = false;
    try {
      refusee = Boolean(localStorage.getItem(CLE));
    } catch {
      refusee = false;
    }
    if (dejaInstallee || refusee) return;

    const surInvite = (e: Event) => {
      e.preventDefault();
      setInvite(e as BeforeInstallPromptEvent);
      setMasque(false);
    };
    const surInstallation = () => setMasque(true);
    window.addEventListener("beforeinstallprompt", surInvite);
    window.addEventListener("appinstalled", surInstallation);

    // Sur iPhone, pas d'invite native : on explique après quelques secondes de visite.
    const estIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const minuterie = estIos
      ? window.setTimeout(() => {
          setIos(true);
          setMasque(false);
        }, 20_000)
      : undefined;

    return () => {
      window.removeEventListener("beforeinstallprompt", surInvite);
      window.removeEventListener("appinstalled", surInstallation);
      if (minuterie) window.clearTimeout(minuterie);
    };
  }, []);

  const refuser = () => {
    try {
      localStorage.setItem(CLE, "1");
    } catch {
      // ignoré
    }
    setMasque(true);
  };

  // Pas sur la carte : l'invite cacherait la bascule liste / carte.
  if (masque || (!invite && !ios) || chemin.startsWith("/carte")) return null;

  return (
    <div className="animate-apparition fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[1150] mx-auto max-w-md lg:bottom-6">
      <div className="flex items-start gap-3 rounded-3xl border border-sable bg-papier p-4 shadow-2xl">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-nuit">
          <LogoMarque className="h-7 w-7" fond="nuit" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-encre">{NOM_APPLI} sur votre téléphone</p>
          {invite ? (
            <p className="mt-0.5 text-sm text-encre-douce">La carte, les horaires et les urgences à portée de main, même en maraude.</p>
          ) : (
            <p className="mt-0.5 text-sm text-encre-douce">
              Touchez <Share className="inline h-3.5 w-3.5 align-[-2px]" aria-label="Partager" /> puis « Sur l’écran
              d’accueil ».
            </p>
          )}
          {invite && (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await invite.prompt();
                  await invite.userChoice;
                  setInvite(null);
                  setMasque(true);
                }}
                className="rounded-full bg-coeur px-4 py-2 text-sm font-bold text-white hover:bg-coeur-fonce"
              >
                Installer
              </button>
              <button type="button" onClick={refuser} className="rounded-full px-3 py-2 text-sm font-semibold text-encre-douce hover:text-encre">
                Plus tard
              </button>
            </div>
          )}
        </div>
        <button type="button" onClick={refuser} className="-m-1 rounded-full p-1 text-encre-pale hover:text-encre" aria-label="Fermer">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
