/**
 * Le code d'équipe des maraudes, gardé sur le téléphone de l'équipe. Le même
 * code ouvre l'Espace maraudes et le fil de la Coordination solidaire.
 */

const CLE_CODE = "cdp-code-maraudes";

export function lireCode(): string | null {
  try {
    return localStorage.getItem(CLE_CODE);
  } catch {
    return null;
  }
}

export function memoriserCode(code: string | null) {
  try {
    if (code) localStorage.setItem(CLE_CODE, code);
    else localStorage.removeItem(CLE_CODE);
  } catch {
    // stockage indisponible : il faudra ressaisir le code
  }
}
