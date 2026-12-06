/**
 * Les gestes des équipes, lancés depuis la feuille « Que voulez-vous
 * signaler ? » (bouton du milieu de la barre du bas). Sur la page
 * Coordination, un événement les transmet ; ailleurs, l'adresse
 * /coordination?geste=… les ouvre à l'arrivée.
 */
export type GesteCoordination = "itineraire" | "besoin" | "distribuer" | "info";

export const GESTES: GesteCoordination[] = ["itineraire", "besoin", "distribuer", "info"];

export const EVENEMENT_GESTE = "cdp-geste-coordination";

export function lancerGeste(geste: GesteCoordination) {
  window.dispatchEvent(new CustomEvent<GesteCoordination>(EVENEMENT_GESTE, { detail: geste }));
}

export function estGeste(valeur: unknown): valeur is GesteCoordination {
  return GESTES.includes(valeur as GesteCoordination);
}
