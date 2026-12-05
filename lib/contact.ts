export interface MoyenContact {
  type: "tel" | "email" | "web" | "texte";
  libelle: string;
  href?: string;
}

/** « 0142335022 » → « 01 42 33 50 22 » ; les numéros courts restent tels quels. */
export function formatTelephone(brut: string): string {
  const chiffres = brut.replace(/[^\d+]/g, "");
  if (/^0\d{9}$/.test(chiffres)) return chiffres.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  if (/^\+33\d{9}$/.test(chiffres)) return `+33 ${chiffres.slice(3).replace(/(\d)(\d{2})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4 $5")}`;
  return brut.trim();
}

/**
 * Découpe un champ « contact » libre (« 01 44 78 39 00 | contact@… ») en
 * moyens de contact cliquables. La barre oblique ne sépare que des numéros
 * (« 01… / 06… ») : celle d'une adresse web (« site.fr/page ») est gardée.
 */
export function moyensDeContact(contact?: string): MoyenContact[] {
  if (!contact?.trim()) return [];
  const morceaux = contact
    .split(/\s*[|;,]\s*|\s+\/\s+|(?<=\d)\s*\/\s*(?=[\d+])|\s+-\s+/)
    .map((m) => m.trim())
    .filter(Boolean);
  const resultat: MoyenContact[] = [];
  for (const m of morceaux) {
    if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(m)) {
      resultat.push({ type: "email", libelle: m, href: `mailto:${m}` });
    } else if (/^(https?:\/\/|www\.)/i.test(m) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(m)) {
      const url = m.startsWith("http") ? m : `https://${m}`;
      resultat.push({ type: "web", libelle: m.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: url });
    } else if (/^[\d\s.+()]{3,}$/.test(m) && m.replace(/\D/g, "").length >= 3) {
      const chiffres = m.replace(/[^\d+]/g, "");
      resultat.push({ type: "tel", libelle: formatTelephone(m), href: `tel:${chiffres}` });
    } else {
      resultat.push({ type: "texte", libelle: m });
    }
  }
  return resultat;
}

export function lienItineraire(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function domaine(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Les descriptions importées sont parfois coupées : on l'indique par une ellipse. */
export function descriptionPropre(d?: string): string | undefined {
  if (!d) return undefined;
  const t = d.replace(/\s+/g, " ").trim();
  return /[.!?…)»"]$/.test(t) ? t : `${t}…`;
}
