import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";

// ── Horloge partagée ────────────────────────────────────────────────────────
// Null pendant le rendu serveur et l'hydratation, puis l'heure courante
// rafraîchie toutes les 30 s : évite les écarts d'hydratation sur « il y a 5 min ».

let instant = Date.now();
const abonnesHorloge = new Set<() => void>();
let minuterie: ReturnType<typeof setInterval> | undefined;

function abonnerHorloge(rappel: () => void) {
  abonnesHorloge.add(rappel);
  if (minuterie === undefined) {
    instant = Date.now();
    minuterie = setInterval(() => {
      instant = Date.now();
      abonnesHorloge.forEach((a) => a());
    }, 30_000);
  }
  return () => {
    abonnesHorloge.delete(rappel);
    if (abonnesHorloge.size === 0 && minuterie !== undefined) {
      clearInterval(minuterie);
      minuterie = undefined;
    }
  };
}

export function useMaintenant(): number | null {
  return useSyncExternalStore(
    abonnerHorloge,
    () => instant,
    () => null
  );
}

// ── Rafraîchissement périodique ────────────────────────────────────────────

/**
 * Appelle `rappel` toutes les `ms` millisecondes tant que l'onglet est visible,
 * et immédiatement quand on revient sur l'onglet.
 */
export function useIntervalleVisible(rappel: () => void, ms: number, actif = true) {
  const ref = useRef(rappel);
  useEffect(() => {
    ref.current = rappel;
  });
  useEffect(() => {
    if (!actif) return;
    let id: ReturnType<typeof setInterval> | undefined;
    const arreter = () => {
      if (id !== undefined) clearInterval(id);
      id = undefined;
    };
    const lancer = () => {
      arreter();
      id = setInterval(() => ref.current(), ms);
    };
    const surVisibilite = () => {
      if (document.visibilityState === "visible") {
        ref.current();
        lancer();
      } else {
        arreter();
      }
    };
    if (document.visibilityState === "visible") lancer();
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      arreter();
      document.removeEventListener("visibilitychange", surVisibilite);
    };
  }, [ms, actif]);
}

// ── Stockage local (préférences de chaque visiteur) ────────────────────────

const EVENEMENT_STOCKAGE = "cdp-stockage";

function abonnerStockage(rappel: () => void) {
  window.addEventListener("storage", rappel);
  window.addEventListener(EVENEMENT_STOCKAGE, rappel);
  return () => {
    window.removeEventListener("storage", rappel);
    window.removeEventListener(EVENEMENT_STOCKAGE, rappel);
  };
}

/**
 * Une valeur conservée dans le navigateur du visiteur (identité dans les
 * canaux, intentions pour lesquelles il a prié…). Fonctionne aussi quand le
 * stockage est bloqué : la valeur initiale est alors utilisée.
 */
export function useStockageLocal<T>(cle: string, initial: T): [T, (valeur: T) => void] {
  const lire = useCallback(() => {
    try {
      return localStorage.getItem(cle);
    } catch {
      return null;
    }
  }, [cle]);
  const brut = useSyncExternalStore(abonnerStockage, lire, () => null);
  const valeur = useMemo(() => {
    if (brut === null) return initial;
    try {
      return JSON.parse(brut) as T;
    } catch {
      return initial;
    }
  }, [brut, initial]);
  const ecrire = useCallback(
    (v: T) => {
      try {
        localStorage.setItem(cle, JSON.stringify(v));
      } catch {
        // stockage indisponible (navigation privée…) : tant pis, rien de grave
      }
      window.dispatchEvent(new Event(EVENEMENT_STOCKAGE));
    },
    [cle]
  );
  return [valeur, ecrire];
}

/** Vrai une fois le composant monté dans le navigateur. */
export function useMonte(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

/** Vrai quand la requête média correspond (faux pendant le rendu serveur). */
export function useRequeteMedia(requete: string): boolean {
  return useSyncExternalStore(
    (rappel) => {
      const mq = window.matchMedia(requete);
      mq.addEventListener("change", rappel);
      return () => mq.removeEventListener("change", rappel);
    },
    () => window.matchMedia(requete).matches,
    () => false
  );
}
