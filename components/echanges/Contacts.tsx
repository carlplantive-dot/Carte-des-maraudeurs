"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Globe, HandHeart, Mail, Map as IconeCarte, MapPin, Phone, Search } from "lucide-react";
import { domaine, formatTelephone } from "@/lib/contact";
import { normaliser } from "@/lib/format";

/** Une fiche de l'annuaire d'un canal : un organisme, une paroisse, un commerce. */
export interface FicheContact {
  id: string;
  nom: string;
  initiales: string;
  /** « 4 actions · Maraudes de rue », le quartier, le type de commerce… */
  sousTitre?: string;
  actions?: { id: number; nom: string; quand: string; aujourdhui: boolean }[];
  adresse?: string;
  telephones: string[];
  emails: string[];
  sites: string[];
  lienCarte?: { href: string; libelle: string };
  benevole?: string;
  exemple?: boolean;
}

interface Props {
  fiches: FicheContact[];
  /** Couleurs de la pastille d'initiales (celles du canal). */
  couleur: string;
  fond: string;
  /** Sur ordinateur, une colonne serrée à droite de la conversation. */
  compact?: boolean;
  intro?: string;
}

function Coordonnees({ fiche, compact }: { fiche: FicheContact; compact?: boolean }) {
  const lien = "flex items-start gap-2.5 font-semibold text-encre hover:text-coeur";
  const icone = `mt-[3px] h-4 w-4 flex-shrink-0 text-encre-douce ${compact ? "hidden" : ""}`;
  return (
    <>
      {fiche.adresse && (
        <p className={`flex items-start gap-2.5 text-encre-douce ${compact ? "" : "font-semibold"}`}>
          <MapPin className={icone} aria-hidden />
          {fiche.adresse}
        </p>
      )}
      {fiche.telephones.map((t) => (
        <a key={t} href={`tel:${t.replace(/[^\d+]/g, "")}`} className={lien}>
          <Phone className={icone} aria-hidden />
          {formatTelephone(t)}
        </a>
      ))}
      {fiche.emails.map((e) => (
        <a key={e} href={`mailto:${e}`} className={`${lien} break-all`}>
          <Mail className={icone} aria-hidden />
          {e}
        </a>
      ))}
    </>
  );
}

function CarteContact({ fiche, couleur, fond }: { fiche: FicheContact; couleur: string; fond: string }) {
  const aCoordonnees = fiche.adresse || fiche.telephones.length || fiche.emails.length || fiche.sites.length;
  return (
    <li className="flex flex-col gap-3.5 rounded-[22px] border border-sable bg-papier p-4 shadow-[0_10px_26px_-20px_rgb(57_48_46/0.45)]">
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[14px] text-[15px] font-bold"
          style={{ background: fond, color: couleur }}
          aria-hidden
        >
          {fiche.initiales}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <h2 className="flex flex-wrap items-center gap-2 font-display text-lg font-bold leading-[1.15] tracking-[-0.01em] text-encre">
            {fiche.nom}
            {fiche.exemple && (
              <span className="rounded-full bg-sable px-2 py-0.5 font-sans text-[11px] font-bold uppercase tracking-wide text-encre-douce">Exemple</span>
            )}
          </h2>
          {fiche.sousTitre && <span className="text-[13.5px] text-encre-douce">{fiche.sousTitre}</span>}
        </span>
      </div>

      {fiche.actions && fiche.actions.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {fiche.actions.map((a) => (
            <li key={a.id}>
              <Link href={`/action/${a.id}`} className="group flex flex-col gap-px text-encre">
                <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold leading-[1.3] group-hover:text-coeur">
                  {a.nom}
                  {a.aujourdhui && (
                    <span className="rounded-full bg-sauge-pale px-2 text-xs font-bold text-sauge-fonce">Ce soir</span>
                  )}
                </span>
                <span className="text-sm text-encre-douce">{a.quand}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {aCoordonnees ? (
        <div className={`flex flex-col gap-2 text-[15px] ${fiche.actions?.length ? "border-t border-sable pt-3" : ""}`}>
          <Coordonnees fiche={fiche} />
          {fiche.sites.map((s) => (
            <a key={s} href={s} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2.5 font-semibold text-encre-douce hover:text-coeur">
              <Globe className="mt-[3px] h-4 w-4 flex-shrink-0" aria-hidden />
              {domaine(s)}
            </a>
          ))}
        </div>
      ) : null}

      {(fiche.lienCarte || fiche.benevole) && (
        <div className={`grid gap-2 ${fiche.lienCarte && fiche.benevole ? "grid-cols-2" : "grid-cols-1"}`}>
          {fiche.lienCarte && (
            <Link
              href={fiche.lienCarte.href}
              className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-coeur-pale px-3 text-sm font-bold text-coeur-fonce transition-colors hover:bg-coeur-bord"
            >
              <IconeCarte className="h-4 w-4" aria-hidden />
              {fiche.lienCarte.libelle}
            </Link>
          )}
          {fiche.benevole && (
            <a
              href={fiche.benevole}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-sauge-pale px-3 text-sm font-bold text-sauge-fonce transition-colors hover:bg-[#d5eadc]"
            >
              <HandHeart className="h-4 w-4" aria-hidden />
              Devenir bénévole
            </a>
          )}
        </div>
      )}
    </li>
  );
}

function LigneContact({ fiche }: { fiche: FicheContact }) {
  // Colonne serrée : le nom, puis une rangée de petites pastilles. Chaque pastille porte la coordonnée
  // complète (bulle au survol et lecteur d'écran) : rien n'est perdu, tout est à un clic.
  const pastille =
    "inline-flex h-8 w-8 items-center justify-center rounded-full bg-creme-fonce text-encre-douce transition-colors hover:bg-or-pale hover:text-encre";
  const aCoordonnees = fiche.telephones.length + fiche.emails.length + fiche.sites.length > 0 || fiche.benevole;
  return (
    <li className="flex flex-col gap-1.5 border-b border-sable py-2.5 text-sm last:border-b-0">
      <p className="flex items-baseline justify-between gap-2">
        <strong className="min-w-0 truncate text-[14.5px] font-bold text-encre" title={fiche.nom}>
          {fiche.nom}
          {fiche.exemple && <span className="ml-1.5 text-[11px] font-bold uppercase tracking-wide text-encre-pale">Exemple</span>}
        </strong>
        {fiche.lienCarte && (
          <Link href={fiche.lienCarte.href} className="flex-shrink-0 whitespace-nowrap text-[13px] font-bold text-coeur hover:underline">
            {fiche.actions?.length ? `${fiche.actions.length} action${fiche.actions.length > 1 ? "s" : ""}` : fiche.lienCarte.libelle}
          </Link>
        )}
      </p>
      {fiche.sousTitre && !fiche.actions?.length && <p className="truncate text-[13px] text-encre-douce">{fiche.sousTitre}</p>}
      {fiche.adresse && <p className="truncate text-[13px] text-encre-douce" title={fiche.adresse}>{fiche.adresse}</p>}
      {aCoordonnees && (
        <span className="flex flex-wrap items-center gap-1.5">
          {fiche.telephones.map((t) => (
            <a key={t} href={`tel:${t.replace(/[^\d+]/g, "")}`} className={pastille} title={formatTelephone(t)} aria-label={`Appeler ${formatTelephone(t)}`}>
              <Phone className="h-3.5 w-3.5" aria-hidden />
            </a>
          ))}
          {fiche.emails.map((e) => (
            <a key={e} href={`mailto:${e}`} className={pastille} title={e} aria-label={`Écrire à ${e}`}>
              <Mail className="h-3.5 w-3.5" aria-hidden />
            </a>
          ))}
          {fiche.sites.map((s) => (
            <a key={s} href={s} target="_blank" rel="noopener noreferrer" className={pastille} title={domaine(s)} aria-label={`Site ${domaine(s)}`}>
              <Globe className="h-3.5 w-3.5" aria-hidden />
            </a>
          ))}
          {fiche.benevole && (
            <a
              href={fiche.benevole}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-0.5 inline-flex h-8 items-center gap-1 rounded-full bg-sauge-pale px-2.5 text-[12.5px] font-bold text-sauge-fonce hover:bg-[#d5eadc]"
            >
              <HandHeart className="h-3.5 w-3.5" aria-hidden />
              Bénévole
            </a>
          )}
        </span>
      )}
    </li>
  );
}

/** L'annuaire d'un canal : une recherche, puis les fiches. */
export default function Contacts({ fiches, couleur, fond, compact, intro }: Props) {
  const [q, setQ] = useState("");
  const filtrees = useMemo(() => {
    const termes = normaliser(q).split(/\s+/).filter(Boolean);
    if (termes.length === 0) return fiches;
    return fiches.filter((f) => {
      const texte = normaliser(`${f.nom} ${f.sousTitre ?? ""} ${f.adresse ?? ""} ${(f.actions ?? []).map((a) => a.nom).join(" ")}`);
      return termes.every((t) => texte.includes(t));
    });
  }, [q, fiches]);

  return (
    <>
      <label className={`relative block ${compact ? "" : "mx-4 mb-1 mt-3.5"}`}>
        <span className="sr-only">Rechercher un contact</span>
        <Search
          className={`pointer-events-none absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-encre-pale ${compact ? "left-3.5" : "left-4"}`}
          aria-hidden
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={compact ? "Rechercher : Emmaüs, repas…" : "Rechercher : Emmaüs, repas, vestiaire…"}
          className={`w-full rounded-full border border-sable-fonce text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25 ${
            compact ? "h-[42px] bg-creme pl-10 pr-3.5 text-[15px]" : "h-12 bg-papier pl-11 pr-4 text-base"
          }`}
        />
      </label>
      {intro && <p className={`text-sm leading-relaxed text-encre-douce ${compact ? "mt-3" : "mx-4 mt-3"}`}>{intro}</p>}
      <p className="sr-only" aria-live="polite">
        {filtrees.length} résultat{filtrees.length > 1 ? "s" : ""}
      </p>
      {filtrees.length === 0 ? (
        <p className={`text-[15px] text-encre-douce ${compact ? "py-6" : "px-4 py-8"}`}>Aucun contact ne correspond à « {q} ».</p>
      ) : compact ? (
        <ul>{filtrees.map((f) => <LigneContact key={f.id} fiche={f} />)}</ul>
      ) : (
        <ul className="flex flex-col gap-3 px-4 pb-6 pt-3 md:grid md:grid-cols-2">
          {filtrees.map((f) => (
            <CarteContact key={f.id} fiche={f} couleur={couleur} fond={fond} />
          ))}
        </ul>
      )}
    </>
  );
}
