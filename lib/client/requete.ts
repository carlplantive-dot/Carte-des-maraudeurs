/** Petit client HTTP pour les composants : messages d'erreur en français, jamais d'exception. */

export interface Reponse<T> {
  ok: boolean;
  statut: number;
  donnees?: T;
  erreur?: string;
}

interface Options {
  methode?: "GET" | "POST" | "PATCH";
  corps?: unknown;
  jeton?: string;
  signal?: AbortSignal;
}

export async function requete<T>(url: string, options: Options = {}): Promise<Reponse<T>> {
  const avecCorps = options.corps !== undefined;
  try {
    const res = await fetch(url, {
      method: options.methode ?? (avecCorps ? "POST" : "GET"),
      headers: {
        ...(avecCorps ? { "Content-Type": "application/json" } : {}),
        ...(options.jeton ? { Authorization: `Bearer ${options.jeton}` } : {}),
      },
      body: avecCorps ? JSON.stringify(options.corps) : undefined,
      cache: "no-store",
      signal: options.signal,
    });
    const donnees = (await res.json().catch(() => ({}))) as T & { erreur?: string };
    if (!res.ok) {
      return {
        ok: false,
        statut: res.status,
        erreur: donnees?.erreur ?? "Une erreur est survenue. Merci de réessayer dans un instant.",
      };
    }
    return { ok: true, statut: res.status, donnees };
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return { ok: false, statut: 0 };
    return { ok: false, statut: 0, erreur: "Connexion impossible. Vérifiez votre réseau et réessayez." };
  }
}
