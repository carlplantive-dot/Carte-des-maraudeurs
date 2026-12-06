import { useSyncExternalStore } from "react";
import { CanalId } from "@/types/communaute";

/** La clé du dernier message vu dans un canal (pastilles « non lus » de la liste des canaux). */
export function cleVu(canal: CanalId): string {
  return `cdp-vu-${canal}`;
}

const EVENEMENT_VU = "cdp-vu";

/** Note le dernier message vu (date ISO) et prévient les composants qui l'affichent. */
export function marquerVu(canal: CanalId, iso: string) {
  try {
    if (localStorage.getItem(cleVu(canal)) === iso) return;
    localStorage.setItem(cleVu(canal), iso);
  } catch {
    return; // stockage indisponible : pas de pastilles, rien de grave
  }
  window.dispatchEvent(new Event(EVENEMENT_VU));
}

function abonner(rappel: () => void) {
  window.addEventListener("storage", rappel);
  window.addEventListener(EVENEMENT_VU, rappel);
  return () => {
    window.removeEventListener("storage", rappel);
    window.removeEventListener(EVENEMENT_VU, rappel);
  };
}

/** La date du dernier message vu dans le canal (null avant toute visite, et pendant le rendu serveur). */
export function useVu(canal: CanalId): string | null {
  return useSyncExternalStore(
    abonner,
    () => {
      try {
        return localStorage.getItem(cleVu(canal));
      } catch {
        return null;
      }
    },
    () => null
  );
}
