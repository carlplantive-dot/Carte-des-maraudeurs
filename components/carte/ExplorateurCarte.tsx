"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Crosshair, List, LocateFixed, Map as IconeCarte, Search, SlidersHorizontal, X } from "lucide-react";
import CarteLeaflet from "@/components/carte/CarteLeaflet";
import FicheLieu from "@/components/carte/FicheLieu";
import {
  LIBELLES_TYPES,
  Lieu,
  lieuAction,
  lieuBesoin,
  lieuCommerce,
  lieuParoisse,
  normaliser,
  ORDRE_TYPES,
  TypeLieu,
} from "@/components/carte/lieux";
import Icone from "@/components/Icone";
import { BadgeBientot, BadgeEnCours, BadgeExemple } from "@/components/ui/Badges";
import type { Paroisse } from "@/data/paroisses";
import { STATUTS_BESOIN } from "@/data/besoins";
import { useIntervalleVisible, useMaintenant } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { ALL_CATEGORIES, CATEGORIES, Categorie, categoriesAction, COUCHES } from "@/lib/categories";
import { aLieuLe, commenceBientot, instantParis, InstantParis, isEnCours, plageHoraire, resumeJours } from "@/lib/time";
import { CENTRE_COEUR, distanceKm } from "@/lib/zone";
import { puce } from "@/lib/styles";
import { BesoinPublic, Commerce } from "@/types/communaute";
import { Maraude } from "@/types/maraude";

export interface DonneesCarte {
  actions: { action: Maraude; surLaCarte: boolean }[];
  paroisses: (Paroisse & { actionsLiees: number[] })[];
  /** Fiches statiques (exemples) ; les fiches validées sont chargées à part. */
  commerces: Commerce[];
  /** Origine des actions : le Google Sheet de la Carte des maraudeurs, ou les données intégrées. */
  source: "sheets" | "static";
}

type Quand = "tout" | "aujourdhui" | "maintenant";
type Couches = Record<TypeLieu, boolean>;

const COULEURS_COUCHES: Record<TypeLieu, string> = {
  action: "#C2412D",
  besoin: COUCHES.besoin.color,
  paroisse: COUCHES.paroisse.color,
  commerce: COUCHES.commerce.color,
};

const LIBELLES_COURTS: Record<TypeLieu, string> = {
  action: "Actions",
  besoin: "Besoins",
  paroisse: "Paroisses",
  commerce: "Commerces",
};

const QUAND: { id: Quand; libelle: string }[] = [
  { id: "tout", libelle: "Toute la semaine" },
  { id: "aujourdhui", libelle: "Aujourd’hui" },
  { id: "maintenant", libelle: "En ce moment" },
];

function lireUrl() {
  const p = new URLSearchParams(window.location.search);
  const couche = p.get("couche") as TypeLieu | null;
  const quand = p.get("quand") as Quand | null;
  const categorie = p.get("categorie") as Categorie | null;
  let selection: string | null = null;
  for (const type of ORDRE_TYPES) {
    const valeur = p.get(type);
    if (valeur) selection = `${type}-${valeur}`;
  }
  return {
    q: p.get("q") ?? "",
    couche: couche && ORDRE_TYPES.includes(couche) ? couche : null,
    quand: quand && QUAND.some((x) => x.id === quand) ? quand : "tout",
    categorie: categorie && ALL_CATEGORIES.includes(categorie) ? categorie : null,
    selection,
  };
}

function ecrireUrl(selection: string | null) {
  const url = new URL(window.location.href);
  for (const type of ORDRE_TYPES) url.searchParams.delete(type);
  if (selection) {
    const [type, ...reste] = selection.split("-");
    url.searchParams.set(type, reste.join("-"));
  }
  window.history.replaceState(null, "", url);
}

function formatDistance(km: number): string {
  if (km < 1) return `à ${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `à ${km.toFixed(1).replace(".", ",")} km`;
}

export default function ExplorateurCarte({ donnees }: { donnees: DonneesCarte }) {
  const [initial] = useState(lireUrl);
  const [q, setQ] = useState(initial.q);
  const [quand, setQuand] = useState<Quand>(initial.quand);
  const [categories, setCategories] = useState<Categorie[]>(initial.categorie ? [initial.categorie] : []);
  const [couches, setCouches] = useState<Couches>(() =>
    initial.couche
      ? { action: initial.couche === "action", besoin: initial.couche === "besoin", paroisse: initial.couche === "paroisse", commerce: initial.couche === "commerce" }
      : { action: true, besoin: true, paroisse: true, commerce: true }
  );
  const [selection, setSelection] = useState<string | null>(initial.selection);
  const [vueMobile, setVueMobile] = useState<"carte" | "liste">("carte");
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  // Sur grand écran, les filtres détaillés sont repliables pour laisser la place à la liste.
  const [filtresBureau, setFiltresBureau] = useState(() => typeof window !== "undefined" && window.innerHeight >= 980);
  const [besoins, setBesoins] = useState<BesoinPublic[]>([]);
  const [commercesValides, setCommercesValides] = useState<Commerce[]>([]);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [messageGeo, setMessageGeo] = useState<string | null>(null);
  const [recadrage, setRecadrage] = useState(0);

  const maintenant = useMaintenant() ?? 0;
  const instant = useMemo<InstantParis>(() => instantParis(new Date(maintenant)), [maintenant]);

  // Couches vivantes : besoins signalés et commerces validés.
  const appliquer = useCallback((besoinsRecus?: BesoinPublic[], commercesRecus?: Commerce[]) => {
    // On ne remplace une liste que si elle a changé, pour ne pas redessiner la carte pour rien.
    const signature = (l: { id: string; statut?: string }[]) => l.map((x) => `${x.id}:${x.statut ?? ""}`).join("|");
    if (besoinsRecus) setBesoins((avant) => (signature(avant) === signature(besoinsRecus) ? avant : besoinsRecus));
    if (commercesRecus) setCommercesValides((avant) => (signature(avant) === signature(commercesRecus) ? avant : commercesRecus));
  }, []);
  const lireCouches = useCallback(
    () =>
      Promise.all([
        requete<{ besoins: BesoinPublic[] }>("/api/besoins"),
        requete<{ commerces: Commerce[] }>("/api/commerces"),
      ]),
    []
  );
  const charger = useCallback(async () => {
    const [rb, rc] = await lireCouches();
    appliquer(rb.donnees?.besoins, rc.donnees?.commerces);
  }, [lireCouches, appliquer]);
  useEffect(() => {
    let actif = true;
    lireCouches().then(([rb, rc]) => {
      if (actif) appliquer(rb.donnees?.besoins, rc.donnees?.commerces);
    });
    return () => {
      actif = false;
    };
  }, [lireCouches, appliquer]);
  useIntervalleVisible(charger, 60_000);

  const lieuxActions = useMemo(() => donnees.actions.map(({ action, surLaCarte }) => lieuAction(action, surLaCarte)), [donnees.actions]);
  const actionsParId = useMemo(() => new Map(donnees.actions.map(({ action }) => [action.id, action])), [donnees.actions]);
  const lieuxParoisses = useMemo(
    () =>
      donnees.paroisses.map((p) =>
        lieuParoisse(p, [
          ...new Set(p.actionsLiees.flatMap((id) => (actionsParId.has(id) ? categoriesAction(actionsParId.get(id)!) : []))),
        ])
      ),
    [donnees.paroisses, actionsParId]
  );
  const lieuxCommerces = useMemo(
    () => [...commercesValides, ...donnees.commerces].map(lieuCommerce),
    [commercesValides, donnees.commerces]
  );
  const lieuxBesoins = useMemo(() => besoins.filter((b) => b.statut !== "resolu").map(lieuBesoin), [besoins]);
  const tous = useMemo(
    () => [...lieuxActions, ...lieuxBesoins, ...lieuxParoisses, ...lieuxCommerces],
    [lieuxActions, lieuxBesoins, lieuxParoisses, lieuxCommerces]
  );
  const parCle = useMemo(() => new Map(tous.map((l) => [l.cle, l])), [tous]);

  const termes = useMemo(() => normaliser(q).split(/\s+/).filter(Boolean), [q]);
  // Un même filtre pour toutes les couches : le type d'aide vaut pour les actions,
  // les paroisses (selon leurs actions), les commerces (selon leurs offres) et les besoins.
  const passe = useCallback(
    (l: Lieu, { sansCategorie = false, sansCouche = false } = {}) => {
      if (!sansCouche && !couches[l.type]) return false;
      if (termes.length > 0 && !termes.every((t) => l.recherche.includes(t))) return false;
      if (!sansCategorie && categories.length > 0 && !l.aides.some((c) => categories.includes(c))) return false;
      if (quand !== "tout") {
        const aLieu = (a: Maraude) => (quand === "aujourdhui" ? aLieuLe(a, instant.jour, instant.mois) : isEnCours(a, instant));
        if (l.type === "action" && !aLieu(l.action)) return false;
        if (l.type === "paroisse" && !l.paroisse.actionsLiees.some((id) => actionsParId.has(id) && aLieu(actionsParId.get(id)!))) return false;
      }
      return true;
    },
    [couches, termes, categories, quand, instant, actionsParId]
  );
  const filtres = useMemo(() => tous.filter((l) => passe(l)), [tous, passe]);
  const comptesCategories = useMemo(() => {
    const base = tous.filter((l) => passe(l, { sansCategorie: true }));
    return new Map(ALL_CATEGORIES.map((c) => [c, base.filter((l) => l.aides.includes(c)).length]));
  }, [tous, passe]);
  const comptesCouches = useMemo(() => {
    const base = tous.filter((l) => passe(l, { sansCouche: true }));
    return new Map(ORDRE_TYPES.map((t) => [t, base.filter((l) => l.type === t).length]));
  }, [tous, passe]);
  const surLaCarte = useMemo(
    () => filtres.filter((l) => l.lat !== undefined && l.lng !== undefined && (l.type !== "action" || l.surLaCarte)),
    [filtres]
  );

  const distances = useMemo(() => {
    const d = new Map<string, number>();
    if (!position) return d;
    for (const l of filtres) if (l.lat !== undefined && l.lng !== undefined) d.set(l.cle, distanceKm(position, [l.lat, l.lng]));
    return d;
  }, [filtres, position]);

  const groupes = useMemo(() => {
    const rang = (l: Lieu) => {
      if (l.type !== "action") return 2;
      if (isEnCours(l.action, instant)) return 0;
      return aLieuLe(l.action, instant.jour, instant.mois) ? 1 : 2;
    };
    return ORDRE_TYPES.map((type) => {
      const liste = filtres.filter((l) => l.type === type);
      if (position) {
        liste.sort((a, b) => (distances.get(a.cle) ?? 99) - (distances.get(b.cle) ?? 99));
      } else if (type !== "besoin") {
        liste.sort((a, b) => rang(a) - rang(b) || a.titre.localeCompare(b.titre, "fr"));
      }
      return { type, liste };
    }).filter((g) => g.liste.length > 0);
  }, [filtres, position, distances, instant]);

  const lieuSelectionne = selection ? parCle.get(selection) : undefined;
  const nbFiltres = categories.length + (quand !== "tout" ? 1 : 0) + ORDRE_TYPES.filter((t) => !couches[t]).length;

  const choisir = useCallback((cle: string | null) => {
    setSelection(cle);
    if (cle) setVueMobile("carte");
    ecrireUrl(cle);
  }, []);

  const reinitialiser = () => {
    setQ("");
    setQuand("tout");
    setCategories([]);
    setCouches({ action: true, besoin: true, paroisse: true, commerce: true });
    setRecadrage((n) => n + 1);
  };

  const localiser = () => {
    if (!("geolocation" in navigator)) {
      setMessageGeo("La localisation n’est pas disponible sur cet appareil.");
      return;
    }
    setMessageGeo("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos: [number, number] = [p.coords.latitude, p.coords.longitude];
        setPosition(pos);
        setMessageGeo(distanceKm(pos, CENTRE_COEUR) > 4 ? "Vous êtes loin du cœur de Paris : les distances sont indicatives." : null);
      },
      () => setMessageGeo("Position indisponible : vérifiez l’autorisation de localisation."),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  };

  const basculerCategorie = (c: Categorie) =>
    setCategories((actuelles) => (actuelles.includes(c) ? actuelles.filter((x) => x !== c) : [...actuelles, c]));

  // ── Morceaux d'interface ────────────────────────────────────────────────
  const champRecherche = (
    <label className="relative block">
      <span className="sr-only">Rechercher une initiative, une rue, une association</span>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-encre-pale" aria-hidden />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Repas, vestiaire, Saint-Eustache, rue…"
        className="w-full rounded-full border border-sable-fonce bg-papier py-3 pl-11 pr-10 text-[15px] text-encre shadow-douce placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25"
      />
      {q && (
        <button
          type="button"
          onClick={() => setQ("")}
          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-encre-pale hover:bg-creme-fonce hover:text-encre"
          aria-label="Effacer la recherche"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </label>
  );

  const choixQuand = (
    <div className="grid grid-cols-3 gap-1 rounded-full bg-creme-fonce p-1" role="radiogroup" aria-label="Quand ?">
      {QUAND.map((x) => (
        <button
          key={x.id}
          type="button"
          role="radio"
          aria-checked={quand === x.id}
          onClick={() => setQuand(x.id)}
          className={`rounded-full px-2 py-1.5 text-[13px] font-semibold transition-colors ${
            quand === x.id ? "bg-papier text-encre shadow-douce" : "text-encre-douce hover:text-encre"
          }`}
        >
          {x.libelle}
        </button>
      ))}
    </div>
  );

  const choixCategories = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Type d’aide">
      {ALL_CATEGORIES.map((c) => {
        const actif = categories.includes(c);
        const n = comptesCategories.get(c) ?? 0;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={actif}
            onClick={() => basculerCategorie(c)}
            title={CATEGORIES[c].label}
            className={`${puce(actif)} px-2.5 py-1 text-[13px] ${!actif && n === 0 ? "opacity-45" : ""}`}
          >
            <span style={{ color: actif ? "#fff" : CATEGORIES[c].color }}>
              <Icone nom={CATEGORIES[c].icone} className="h-3.5 w-3.5" />
            </span>
            {c}
            <span className={`text-[11px] font-bold ${actif ? "text-white/80" : "text-encre-pale"}`}>{n}</span>
          </button>
        );
      })}
    </div>
  );

  const choixCouches = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Afficher sur la carte">
      {ORDRE_TYPES.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={couches[t]}
          onClick={() => setCouches((c) => ({ ...c, [t]: !c[t] }))}
          title={LIBELLES_TYPES[t]}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold transition-colors ${
            couches[t] ? "border-sable-fonce bg-papier text-encre shadow-douce" : "border-dashed border-sable-fonce bg-transparent text-encre-pale line-through decoration-1"
          }`}
        >
          <span
            className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
            style={{ background: couches[t] ? COULEURS_COUCHES[t] : "transparent", boxShadow: `inset 0 0 0 1.5px ${COULEURS_COUCHES[t]}` }}
            aria-hidden
          />
          {LIBELLES_COURTS[t]}
          <span className="text-[11px] font-bold text-encre-pale">{comptesCouches.get(t) ?? 0}</span>
        </button>
      ))}
    </div>
  );

  const resume = (
    <div className="flex items-center justify-between gap-3 text-sm">
      <p className="text-encre-douce" aria-live="polite">
        <strong className="text-encre">{filtres.length}</strong> lieu{filtres.length > 1 ? "x" : ""}
        {position && " · triés par distance"}
      </p>
      {(nbFiltres > 0 || q) && (
        <button type="button" onClick={reinitialiser} className="font-semibold text-coeur hover:underline">
          Tout afficher
        </button>
      )}
    </div>
  );

  const liste = (
    <div className="flex flex-col gap-6">
      {groupes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-sable-fonce bg-papier/60 p-6 text-center text-encre-douce">
          <p className="font-semibold text-encre">Aucun résultat</p>
          <p className="mt-1 text-sm">Essayez un autre mot, ou affichez tous les lieux.</p>
          <button type="button" onClick={reinitialiser} className="mt-3 text-sm font-bold text-coeur hover:underline">
            Réinitialiser les filtres
          </button>
        </div>
      )}
      {groupes.map(({ type, liste: lieux }) => (
        <section key={type}>
          <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-encre-douce">
            <span className="h-2 w-2 rounded-full" style={{ background: COULEURS_COUCHES[type] }} aria-hidden />
            {LIBELLES_TYPES[type]} · {lieux.length}
          </h3>
          <ul className="flex flex-col gap-2">
            {lieux.map((l) => (
              <li key={l.cle}>
                <ElementListe
                  lieu={l}
                  instant={instant}
                  actif={l.cle === selection}
                  distance={distances.has(l.cle) ? formatDistance(distances.get(l.cle)!) : undefined}
                  onClick={() => choisir(l.cle)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="px-1 text-xs leading-relaxed text-encre-pale">
        {donnees.actions.length} actions solidaires du secteur, issues de la base de la Carte des maraudeurs (diocèse de
        Paris et associations){donnees.source === "sheets" ? ", mise à jour chaque heure" : ""}.
      </p>
      <p className="rounded-2xl bg-or-pale px-4 py-3 text-sm text-or-fonce">
        Une initiative manque ou a changé ?{" "}
        <Link href="/echanges" className="font-bold underline-offset-2 hover:underline">
          Dites-le dans le canal des acteurs
        </Link>
        .
      </p>
    </div>
  );

  const fiche = (retour: boolean) =>
    lieuSelectionne && (
      <FicheLieu
        lieu={lieuSelectionne}
        maintenant={maintenant}
        distance={distances.has(lieuSelectionne.cle) ? formatDistance(distances.get(lieuSelectionne.cle)!) : undefined}
        onFermer={() => choisir(null)}
        retour={retour}
        actionsParId={actionsParId}
        onSelection={choisir}
      />
    );

  return (
    <div className="relative flex h-[calc(100dvh_-_4rem_-_4.75rem_-_env(safe-area-inset-bottom))] min-h-[28rem] lg:h-[calc(100dvh_-_4rem)]">
      {/* ── Panneau latéral (grand écran) ─────────────────────────────── */}
      <aside className="hidden w-[25rem] flex-shrink-0 flex-col border-r border-sable bg-creme lg:flex xl:w-[27rem]">
        {lieuSelectionne ? (
          <div className="flex-1 overflow-y-auto p-4">{fiche(true)}</div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* En-tête fixe : recherche, moment, accès aux filtres et nombre de résultats */}
            <div className="sticky top-0 z-10 flex flex-col gap-2.5 border-b border-sable bg-creme/95 px-4 pb-3 pt-4 backdrop-blur">
              <h2 className="font-display text-xl font-semibold tracking-tight">La carte des initiatives</h2>
              {champRecherche}
              {choixQuand}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setFiltresBureau((o) => !o)}
                  aria-expanded={filtresBureau}
                  aria-controls="filtres-bureau"
                  className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                    filtresBureau ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre hover:border-or"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
                  Filtres
                  {categories.length + ORDRE_TYPES.filter((t) => !couches[t]).length > 0 && (
                    <span className={`rounded-full px-1.5 text-[11px] font-bold ${filtresBureau ? "bg-white text-encre" : "bg-coeur text-white"}`}>
                      {categories.length + ORDRE_TYPES.filter((t) => !couches[t]).length}
                    </span>
                  )}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${filtresBureau ? "rotate-180" : ""}`} aria-hidden />
                </button>
                <div className="min-w-0 flex-1">{resume}</div>
              </div>
              {!filtresBureau && categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <button key={c} type="button" onClick={() => basculerCategorie(c)} className={`${puce(true)} px-2.5 py-1 text-[12px]`}>
                      {c}
                      <X className="h-3 w-3" aria-hidden />
                      <span className="sr-only">Retirer ce filtre</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {filtresBureau && (
              <div id="filtres-bureau" className="flex flex-col gap-3 border-b border-sable bg-creme-fonce/40 px-4 py-3">
                <p className="-mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Type d’aide</p>
                {choixCategories}
                <p className="-mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Sur la carte</p>
                {choixCouches}
              </div>
            )}
            <div className="p-4">{liste}</div>
          </div>
        )}
      </aside>

      {/* ── Carte ─────────────────────────────────────────────────────── */}
      <div className="relative min-w-0 flex-1">
        <div className="absolute inset-0 isolate z-0">
          <CarteLeaflet lieux={surLaCarte} selection={selection} onSelection={choisir} position={position} recadrage={recadrage} />
        </div>

        {/* Barre de recherche (mobile) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-3 lg:hidden">
          <div className="pointer-events-auto flex gap-2">
            <div className="flex-1">{champRecherche}</div>
            <button
              type="button"
              onClick={() => setFiltresOuverts((o) => !o)}
              aria-expanded={filtresOuverts}
              className={`relative inline-flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full border shadow-douce ${
                filtresOuverts ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre"
              }`}
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden />
              <span className="sr-only">Filtres</span>
              {nbFiltres > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coeur px-1 text-[11px] font-bold text-white">
                  {nbFiltres}
                </span>
              )}
            </button>
          </div>
          {!filtresOuverts && (
            <div className="sans-barre pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
              {QUAND.filter((x) => x.id !== "tout").map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={quand === x.id}
                  onClick={() => setQuand(quand === x.id ? "tout" : x.id)}
                  className={`${puce(quand === x.id)} flex-shrink-0 px-3 py-1.5 text-[13px] shadow-douce`}
                >
                  {x.libelle}
                </button>
              ))}
              {ALL_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={categories.includes(c)}
                  onClick={() => basculerCategorie(c)}
                  className={`${puce(categories.includes(c))} flex-shrink-0 px-3 py-1.5 text-[13px] shadow-douce`}
                >
                  <span style={{ color: categories.includes(c) ? "#fff" : CATEGORIES[c].color }}>
                    <Icone nom={CATEGORIES[c].icone} className="h-3.5 w-3.5" />
                  </span>
                  {c}
                </button>
              ))}
            </div>
          )}
          {filtresOuverts && (
            <div className="animate-apparition pointer-events-auto flex max-h-[60dvh] flex-col gap-3 overflow-y-auto rounded-3xl border border-sable bg-papier p-4 shadow-2xl">
              <p className="text-sm font-bold text-encre">Quand ?</p>
              {choixQuand}
              <p className="text-sm font-bold text-encre">Quel type d’aide ?</p>
              {choixCategories}
              <p className="text-sm font-bold text-encre">Afficher</p>
              {choixCouches}
              {resume}
              <button
                type="button"
                onClick={() => setFiltresOuverts(false)}
                className="rounded-full bg-encre py-3 text-sm font-bold text-white"
              >
                Voir les {filtres.length} lieux
              </button>
            </div>
          )}
        </div>

        {/* Boutons de la carte */}
        <div className="absolute right-3 top-[7.25rem] z-10 flex flex-col gap-2 lg:top-3">
          <button
            type="button"
            onClick={localiser}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-sable bg-papier px-3.5 text-sm font-semibold text-encre shadow-douce hover:border-or"
          >
            <LocateFixed className="h-4 w-4 text-coeur" aria-hidden />
            <span className="hidden sm:inline">Autour de moi</span>
            <span className="sr-only sm:hidden">Autour de moi</span>
          </button>
          <button
            type="button"
            onClick={() => setRecadrage((n) => n + 1)}
            className="inline-flex h-11 w-11 items-center justify-center self-end rounded-full border border-sable bg-papier text-encre shadow-douce hover:border-or"
            title="Recadrer sur les résultats"
          >
            <Crosshair className="h-4 w-4" aria-hidden />
            <span className="sr-only">Recadrer sur les résultats</span>
          </button>
        </div>

        {messageGeo && (
          <div className="absolute left-1/2 top-[7.25rem] z-10 w-[min(22rem,calc(100%_-_6rem))] -translate-x-1/2 rounded-2xl bg-encre/90 px-4 py-2.5 text-center text-sm text-white shadow-douce lg:top-3">
            {messageGeo}
            <button type="button" onClick={() => setMessageGeo(null)} className="ml-2 font-bold text-or" aria-label="Fermer le message">
              ×
            </button>
          </div>
        )}

        {/* Bascule carte / liste (mobile) */}
        {!lieuSelectionne && (
          <button
            type="button"
            onClick={() => setVueMobile((v) => (v === "carte" ? "liste" : "carte"))}
            className="absolute bottom-4 left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-encre px-5 py-3 text-sm font-bold text-white shadow-2xl lg:hidden"
          >
            {vueMobile === "carte" ? (
              <>
                <List className="h-4 w-4" aria-hidden />
                Voir la liste ({filtres.length})
              </>
            ) : (
              <>
                <IconeCarte className="h-4 w-4" aria-hidden />
                Voir la carte
              </>
            )}
          </button>
        )}

        {/* Liste (mobile) */}
        {vueMobile === "liste" && (
          <div className="absolute inset-0 z-30 overflow-y-auto bg-creme px-4 pb-24 pt-[7.5rem] lg:hidden">
            <div className="mb-4">{resume}</div>
            {liste}
          </div>
        )}

        {/* Fiche (mobile) */}
        {lieuSelectionne && (
          <div className="animate-tiroir absolute inset-x-0 bottom-0 z-40 max-h-[64%] overflow-y-auto rounded-t-[1.75rem] border-t border-sable bg-papier px-5 pb-6 pt-3 shadow-[0_-12px_40px_-12px_rgb(57_48_46/0.35)] lg:hidden">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sable-fonce" aria-hidden />
            {fiche(false)}
          </div>
        )}
      </div>
    </div>
  );
}

function ElementListe({
  lieu,
  instant,
  actif,
  distance,
  onClick,
}: {
  lieu: Lieu;
  instant: InstantParis;
  actif: boolean;
  distance?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={actif || undefined}
      className={`flex w-full items-start gap-3 rounded-2xl border bg-papier p-3 text-left shadow-douce transition-colors ${
        actif ? "border-or" : "border-transparent hover:border-or/60"
      }`}
    >
      <span
        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ background: lieu.fond, color: lieu.couleur }}
      >
        <Icone nom={lieu.icone} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold leading-snug text-encre">{lieu.titre}</span>
          {lieu.type === "action" && isEnCours(lieu.action, instant) && <BadgeEnCours />}
          {lieu.type === "action" && !isEnCours(lieu.action, instant) && commenceBientot(lieu.action, instant) && <BadgeBientot />}
          {lieu.type === "besoin" && (
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUTS_BESOIN[lieu.besoin.statut].classes}`}>
              {STATUTS_BESOIN[lieu.besoin.statut].libelle}
            </span>
          )}
          {lieu.type === "commerce" && lieu.commerce.exemple && <BadgeExemple />}
        </span>
        <span className="block truncate text-sm text-encre-douce">{lieu.sousTitre}</span>
        {lieu.type === "action" && (
          <span className="mt-0.5 block text-sm text-encre-douce">
            {resumeJours(lieu.action.jours)} · {plageHoraire(lieu.action)}
            {!lieu.surLaCarte && <span className="text-encre-pale"> · lieu variable</span>}
          </span>
        )}
        {distance && <span className="mt-0.5 block text-xs font-semibold text-or-fonce">{distance}</span>}
      </span>
    </button>
  );
}
