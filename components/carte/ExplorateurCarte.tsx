"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Crosshair, List, LocateFixed, Map as IconeCarte, Search, SlidersHorizontal, Star, X, Clock } from "lucide-react";
import CarteLeaflet from "@/components/carte/CarteLeaflet";
import FicheLieu from "@/components/carte/FicheLieu";
import {
  estAction,
  Lieu,
  lieuAction,
  lieuBesoin,
  lieuCommerce,
  lieuParoisse,
  normaliser,
  FAMILLES_MASQUEES,
  ORDRE_TYPES,
  TYPES,
  TypeLieu,
} from "@/components/carte/lieux";
import Icone from "@/components/Icone";
import { BadgeExemple } from "@/components/ui/Badges";
import type { Paroisse } from "@/data/paroisses";
import { STATUTS_BESOIN } from "@/data/besoins";
import { useIntervalleVisible, useMaintenant } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { AIDES, aidesAction, TOUTES_AIDES } from "@/lib/aides";
import { aLieuLe, commenceBientot, compareHoraire, instantParis, InstantParis, isEnCours, JOURS, libellePlages, plageHoraire, resumeJours } from "@/lib/time";
import { CENTRE_COEUR, distanceKm } from "@/lib/zone";
import { puce } from "@/lib/styles";
import { BesoinPublic, Commerce } from "@/types/communaute";
import { Aide, Jour, Maraude } from "@/types/maraude";

export interface DonneesCarte {
  actions: { action: Maraude; surLaCarte: boolean }[];
  paroisses: (Paroisse & { actionsLiees: number[] })[];
  /** Fiches statiques (exemples) ; les fiches validées sont chargées à part. */
  commerces: Commerce[];
  /** Origine des actions : le Google Sheet de la Carte des maraudeurs, ou les données intégrées. */
  source: "sheets" | "static";
}

/** Toute la semaine, aujourd'hui, en ce moment, ou un jour précis de la semaine. */
type Quand = "tout" | "aujourdhui" | "maintenant" | Jour;
type Famille = TypeLieu | "tout";

const estJour = (x: string | null): x is Jour => !!x && (JOURS as string[]).includes(x);

const QUAND: { id: Quand; libelle: string }[] = [
  { id: "tout", libelle: "Toute la semaine" },
  { id: "aujourdhui", libelle: "Aujourd’hui" },
  { id: "maintenant", libelle: "En ce moment" },
];

/**
 * Un seul filtre, par besoin (choix de Carlito, 8 décembre 2026) : un maraudeur pense
 * « il a faim », pas « je cherche un type de structure ». La rangée des familles est masquée.
 */
const FILTRE_FAMILLES = false;

function lireUrl() {
  const p = new URLSearchParams(window.location.search);
  const couche = p.get("couche") as TypeLieu | null;
  const quand = p.get("quand") as Quand | null;
  const jour = p.get("jour");
  // Anciens liens (?categorie=Repas) : traduits en besoin, ou en famille pour les maraudes.
  const ancienne = p.get("categorie");
  // Un ou plusieurs besoins : ?aide=repas,douche
  const aides = (p.get("aide") ?? (ancienne ? AIDE_DE_CATEGORIE[ancienne] ?? "" : ""))
    .split(",")
    .filter((a): a is Aide => (TOUTES_AIDES as string[]).includes(a));
  const vue = p.get("vue");
  let selection: string | null = null;
  for (const type of PARAMETRES_SELECTION) {
    const valeur = p.get(type);
    if (valeur) selection = `${type}-${valeur}`;
  }
  return {
    q: p.get("q") ?? "",
    famille: (FILTRE_FAMILLES && couche && ORDRE_TYPES.includes(couche) ? couche : "tout") as Famille,
    quand: (estJour(jour) ? jour : quand && QUAND.some((x) => x.id === quand) ? quand : "tout") as Quand,
    aides,
    selection,
    // Sur téléphone, la liste d'abord ; la carte quand on vient montrer un lieu précis.
    vue: (vue === "carte" || vue === "liste" ? vue : selection ? "carte" : "liste") as "carte" | "liste",
  };
}

const AIDE_DE_CATEGORIE: Record<string, Aide> = {
  Repas: "repas",
  Vêtements: "vetements",
  Accueil: "ecoute",
  Accompagnement: "social",
  Soins: "sante",
  Hébergement: "abri",
};

/** Préfixes des clés de lieux, repris dans l'adresse (?action=12, ?paroisse=…). */
const PARAMETRES_SELECTION = ["action", "besoin", "paroisse", "commerce"];

function ecrireUrl(selection: string | null) {
  const url = new URL(window.location.href);
  for (const type of PARAMETRES_SELECTION) url.searchParams.delete(type);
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
  const [aides, setAides] = useState<Aide[]>(initial.aides);
  const [famille, setFamille] = useState<Famille>(initial.famille);
  const [selection, setSelection] = useState<string | null>(initial.selection);
  const [vueMobile, setVueMobile] = useState<"carte" | "liste">(initial.vue);
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  // Sur grand écran, les filtres détaillés sont repliables pour laisser la place à la liste.
  const [filtresBureau, setFiltresBureau] = useState(
    () => typeof window !== "undefined" && (window.innerHeight >= 820 || initial.aides.length > 0 || initial.quand !== "tout")
  );
  const [besoins, setBesoins] = useState<BesoinPublic[]>([]);
  const [commercesValides, setCommercesValides] = useState<Commerce[]>([]);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [messageGeo, setMessageGeo] = useState<string | null>(null);
  // Arrivée depuis « Orienter » (filtres dans l'adresse) : la carte se cadre d'emblée sur les résultats.
  const [recadrage, setRecadrage] = useState(() =>
    !initial.selection && (initial.aides.length > 0 || initial.quand !== "tout" || initial.famille !== "tout") ? 1 : 0
  );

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
      // Couches masquées pour l'instant : on ne les demande pas (réseau faible en maraude).
      Promise.all([
        FAMILLES_MASQUEES.includes("besoin") ? Promise.resolve({ donnees: undefined }) : requete<{ besoins: BesoinPublic[] }>("/api/besoins"),
        FAMILLES_MASQUEES.includes("commerce") ? Promise.resolve({ donnees: undefined }) : requete<{ commerces: Commerce[] }>("/api/commerces"),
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

  // Les maraudes ne sont pas des points sur la carte : leurs fiches sont dans le Programme.
  // Les repas solidaires : seulement ceux du jour.
  const lieuxActions = useMemo(
    () =>
      donnees.actions
        .map(({ action, surLaCarte }) => lieuAction(action, surLaCarte))
        .filter((l) => l.type !== "maraude" && (l.type !== "repas" || (estAction(l) && aLieuLe(l.action, instant.jour, instant.mois)))),
    [donnees.actions, instant]
  );
  const actionsParId = useMemo(() => new Map(donnees.actions.map(({ action }) => [action.id, action])), [donnees.actions]);
  const lieuxParoisses = useMemo(
    () =>
      donnees.paroisses.map((p) =>
        lieuParoisse(p, [
          ...new Set(p.actionsLiees.flatMap((id) => (actionsParId.has(id) ? aidesAction(actionsParId.get(id)!) : []))),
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
    () =>
      [...lieuxActions, ...lieuxParoisses, ...lieuxCommerces, ...lieuxBesoins].filter((l) => !FAMILLES_MASQUEES.includes(l.type)),
    [lieuxActions, lieuxBesoins, lieuxParoisses, lieuxCommerces]
  );
  const parCle = useMemo(() => new Map(tous.map((l) => [l.cle, l])), [tous]);

  const termes = useMemo(() => normaliser(q).split(/\s+/).filter(Boolean), [q]);
  // Un même filtre de besoin pour toutes les familles : il vaut pour les lieux et les maraudes,
  // les paroisses (selon leurs actions), les commerces (selon leurs offres) et les besoins signalés.
  const passe = useCallback(
    (l: Lieu, { sansAide = false, sansFamille = false } = {}) => {
      if (!sansFamille && famille !== "tout" && l.type !== famille) return false;
      if (termes.length > 0 && !termes.every((t) => l.recherche.includes(t))) return false;
      if (!sansAide && aides.length > 0 && !l.aides.some((c) => aides.includes(c))) return false;
      if (quand !== "tout") {
        const aLieu = (a: Maraude) =>
          quand === "maintenant"
            ? isEnCours(a, instant)
            : aLieuLe(a, quand === "aujourdhui" ? instant.jour : quand, instant.mois);
        if (estAction(l) && !aLieu(l.action)) return false;
        if (l.type === "paroisse" && !l.paroisse.actionsLiees.some((id) => actionsParId.has(id) && aLieu(actionsParId.get(id)!))) return false;
      }
      return true;
    },
    [famille, termes, aides, quand, instant, actionsParId]
  );
  const filtres = useMemo(() => tous.filter((l) => passe(l)), [tous, passe]);
  const comptesAides = useMemo(() => {
    const base = tous.filter((l) => passe(l, { sansAide: true }));
    return new Map(TOUTES_AIDES.map((c) => [c, base.filter((l) => l.aides.includes(c)).length]));
  }, [tous, passe]);
  const comptesFamilles = useMemo(() => {
    const base = tous.filter((l) => passe(l, { sansFamille: true }));
    return new Map<Famille, number>([["tout", base.length], ...ORDRE_TYPES.map((t) => [t, base.filter((l) => l.type === t).length] as [Famille, number])]);
  }, [tous, passe]);
  const surLaCarte = useMemo(
    () => filtres.filter((l) => l.lat !== undefined && l.lng !== undefined && (!estAction(l) || l.surLaCarte)),
    [filtres]
  );

  const distances = useMemo(() => {
    const d = new Map<string, number>();
    if (!position) return d;
    for (const l of filtres) if (l.lat !== undefined && l.lng !== undefined) d.set(l.cle, distanceKm(position, [l.lat, l.lng]));
    return d;
  }, [filtres, position]);

  const groupes = useMemo(() => {
    // Les lieux clés d'abord, puis ce qui est ouvert maintenant, puis ce qui a lieu aujourd'hui.
    const rang = (l: Lieu) => {
      if (!estAction(l)) return 3;
      if (l.cle_quartier) return isEnCours(l.action, instant) ? 0 : 1;
      if (isEnCours(l.action, instant)) return 1.5;
      return aLieuLe(l.action, instant.jour, instant.mois) ? 2 : 3;
    };
    return ORDRE_TYPES.map((type) => {
      const liste = filtres.filter((l) => l.type === type);
      if (position) {
        liste.sort((a, b) => (distances.get(a.cle) ?? 99) - (distances.get(b.cle) ?? 99));
      } else if (type === "repas") {
        // Les repas du jour dans l'ordre de la journée : en cours, puis à venir, puis terminés.
        const etape = (l: Lieu) => {
          if (!estAction(l)) return 3;
          if (isEnCours(l.action, instant)) return 0;
          const [h, m] = (l.action.horaire_fin ?? "23:59").split(":").map(Number);
          return h * 60 + m > instant.minutes || h < 6 ? 1 : 2;
        };
        liste.sort((a, b) => etape(a) - etape(b) || (estAction(a) && estAction(b) ? compareHoraire(a.action, b.action) : 0));
      } else if (type !== "besoin") {
        liste.sort((a, b) => rang(a) - rang(b) || a.titre.localeCompare(b.titre, "fr"));
      }
      return { type, liste };
    }).filter((g) => g.liste.length > 0);
  }, [filtres, position, distances, instant]);

  const lieuSelectionne = selection ? parCle.get(selection) : undefined;
  const nbFiltres = aides.length + (quand !== "tout" ? 1 : 0) + (famille !== "tout" ? 1 : 0);

  const choisir = useCallback((cle: string | null) => {
    setSelection(cle);
    if (cle) setVueMobile("carte");
    ecrireUrl(cle);
  }, []);

  const reinitialiser = () => {
    setQ("");
    setQuand("tout");
    setAides([]);
    setFamille("tout");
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

  const basculerAide = (c: Aide) =>
    setAides((actuelles) => (actuelles.includes(c) ? actuelles.filter((x) => x !== c) : [...actuelles, c]));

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
    <div className="flex flex-wrap items-center gap-2">
      <div className="grid min-w-[16rem] flex-1 grid-cols-3 gap-1 rounded-full bg-creme-fonce p-1" role="radiogroup" aria-label="Quand ?">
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
      <label className="relative">
        <span className="sr-only">Un autre jour</span>
        <select
          value={estJour(quand) ? quand : ""}
          onChange={(e) => setQuand((e.target.value || "tout") as Quand)}
          className={`appearance-none rounded-full border py-1.5 pl-3 pr-8 text-[13px] font-semibold focus:outline-none focus:ring-4 focus:ring-or/25 ${
            estJour(quand) ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre"
          }`}
        >
          <option value="">Un autre jour…</option>
          {JOURS.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </select>
        <ChevronDown
          className={`pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${estJour(quand) ? "text-white" : "text-encre-douce"}`}
          aria-hidden
        />
      </label>
    </div>
  );

  // « Je cherche » : une famille de lieux à la fois, les lieux d'accueil en premier.
  const choixFamille = (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Je cherche">
      {(["tout", ...ORDRE_TYPES] as Famille[]).map((f) => {
        const actif = famille === f;
        const info = f === "tout" ? null : TYPES[f];
        const n = comptesFamilles.get(f) ?? 0;
        return (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => setFamille(f)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ${
              actif ? "border-transparent text-white shadow-douce" : "border-sable-fonce bg-papier text-encre hover:border-or"
            } ${!actif && n === 0 ? "opacity-45" : ""}`}
            style={actif ? { background: info?.couleur ?? "var(--color-encre)" } : undefined}
          >
            {info && (
              <span style={{ color: actif ? "#fff" : info.couleur }}>
                <Icone nom={info.icone} className="h-3.5 w-3.5" />
              </span>
            )}
            {info ? info.court : "Tout"}
            <span className={`text-[11px] font-bold ${actif ? "text-white/85" : "text-encre-pale"}`}>{n}</span>
          </button>
        );
      })}
    </div>
  );

  // « Pour quel besoin ? » : plusieurs choix possibles.
  const choixAides = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pour quel besoin ?">
      {TOUTES_AIDES.map((c) => {
        const actif = aides.includes(c);
        const n = comptesAides.get(c) ?? 0;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={actif}
            onClick={() => basculerAide(c)}
            title={AIDES[c].libelle}
            className={`${puce(actif)} px-2.5 py-1 text-[13px] ${!actif && n === 0 ? "opacity-45" : ""}`}
          >
            <span style={{ color: actif ? "#fff" : AIDES[c].color }}>
              <Icone nom={AIDES[c].icone} className="h-3.5 w-3.5" />
            </span>
            {AIDES[c].libelle}
            <span className={`text-[11px] font-bold ${actif ? "text-white/80" : "text-encre-pale"}`}>{n}</span>
          </button>
        );
      })}
    </div>
  );

  // Téléphone : les besoins en tuiles de 3 colonnes (mot court, nom complet lu par les lecteurs d'écran).
  const choixAidesTelephone = (
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Pour quel besoin ?">
      {TOUTES_AIDES.map((c) => {
        const actif = aides.includes(c);
        const n = comptesAides.get(c) ?? 0;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={actif}
            aria-label={`${AIDES[c].libelle}, ${n}`}
            onClick={() => basculerAide(c)}
            className={`flex items-center gap-1 rounded-xl border px-1.5 py-2 text-left text-[12.5px] font-semibold leading-tight tracking-[-0.01em] transition-colors ${
              actif ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre"
            } ${!actif && n === 0 ? "opacity-45" : ""}`}
          >
            <span style={{ color: actif ? "#fff" : AIDES[c].color }}>
              <Icone nom={AIDES[c].icone} className="h-4 w-4 flex-shrink-0" />
            </span>
            <span className="min-w-0 flex-1 truncate">{AIDES[c].court}</span>
            <span className={`text-[10.5px] font-bold ${actif ? "text-white/80" : "text-encre-pale"}`}>{n}</span>
          </button>
        );
      })}
    </div>
  );

  const choixQuandTelephone = (
    <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Quand ?">
      {QUAND.map((x) => (
        <button
          key={x.id}
          type="button"
          role="radio"
          aria-checked={quand === x.id}
          onClick={() => setQuand(x.id)}
          className={`rounded-xl border px-2 py-2 text-[13px] font-semibold transition-colors ${
            quand === x.id ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre"
          }`}
        >
          {x.libelle}
        </button>
      ))}
      <label className="relative">
        <span className="sr-only">Un autre jour</span>
        <select
          value={estJour(quand) ? quand : ""}
          onChange={(e) => setQuand((e.target.value || "tout") as Quand)}
          className={`h-full w-full appearance-none rounded-xl border py-2 pl-3 pr-8 text-[13px] font-semibold focus:outline-none focus:ring-4 focus:ring-or/25 ${
            estJour(quand) ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre"
          }`}
        >
          <option value="">Un autre jour…</option>
          {JOURS.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </select>
        <ChevronDown
          className={`pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${estJour(quand) ? "text-white" : "text-encre-douce"}`}
          aria-hidden
        />
      </label>
    </div>
  );

  // Pas de nombre de lieux : pour un maraudeur, seul compte ce qui est ouvert et proche.
  const avecResume = Boolean(position || nbFiltres > 0 || q);
  const resume = avecResume && (
    <div className="flex items-center justify-between gap-3 text-sm">
      <p className="text-encre-douce">{position && "Triés par distance"}</p>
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
            <span className="h-2 w-2 rounded-full" style={{ background: TYPES[type].couleur }} aria-hidden />
            {TYPES[type].libelle}
          </h3>
          <ul className="overflow-hidden rounded-[18px] bg-papier shadow-douce">
            {lieux.map((l, i) => (
              <li key={l.cle} className={i > 0 ? "border-t border-sable" : undefined}>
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
        Une information est fausse ? Ouvrez la fiche et touchez « Signaler une erreur ».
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
      <aside className="hidden w-1/2 flex-shrink-0 flex-col border-r border-sable bg-creme lg:flex">
        {lieuSelectionne ? (
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-2xl">{fiche(true)}</div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* En-tête fixe : recherche, moment, accès aux filtres et nombre de résultats */}
            <div className="sticky top-0 z-10 flex flex-col gap-2 border-b border-sable bg-creme/95 px-4 pb-2.5 pt-3 backdrop-blur">
              <div className="flex items-center gap-3">
                <h2 className="flex-shrink-0 font-display text-lg font-semibold tracking-tight">Où trouver de l’aide</h2>
                <div className="min-w-0 flex-1 [&_input]:py-2">{champRecherche}</div>
              </div>
              {/* Types puis réglages sur des lignes qui se suivent, sans ligne à moitié vide. */}
              <div className="flex flex-wrap items-center gap-1.5">
                {FILTRE_FAMILLES && (
                  <>
                    <div className="contents [&_button]:px-2.5 [&_button]:py-1 [&>div]:contents">{choixFamille}</div>
                    <span className="mx-1 h-5 w-px bg-sable-fonce" aria-hidden />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setFiltresBureau((o) => !o)}
                  aria-expanded={filtresBureau}
                  aria-controls="filtres-bureau"
                  className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors ${
                    filtresBureau ? "border-encre bg-encre text-white" : "border-sable-fonce bg-papier text-encre hover:border-or"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
                  Besoin, horaires
                  {aides.length + (quand !== "tout" ? 1 : 0) > 0 && (
                    <span className={`rounded-full px-1.5 text-[11px] font-bold ${filtresBureau ? "bg-white text-encre" : "bg-coeur text-white"}`}>
                      {aides.length + (quand !== "tout" ? 1 : 0)}
                    </span>
                  )}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${filtresBureau ? "rotate-180" : ""}`} aria-hidden />
                </button>
                <div className="ml-1 flex-1 whitespace-nowrap">{resume}</div>
              </div>
              {!filtresBureau && aides.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {aides.map((c) => (
                    <button key={c} type="button" onClick={() => basculerAide(c)} className={`${puce(true)} px-2.5 py-1 text-[12px]`}>
                      {AIDES[c].court}
                      <X className="h-3 w-3" aria-hidden />
                      <span className="sr-only">Retirer ce filtre</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {filtresBureau && (
              <div id="filtres-bureau" className="flex flex-col gap-3 border-b border-sable bg-creme-fonce/40 px-4 py-3">
                <p className="-mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Pour quel besoin ?</p>
                {choixAides}
                <p className="-mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Quand ?</p>
                {choixQuand}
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
            <>
              {FILTRE_FAMILLES && (
              <div className="sans-barre pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5" role="radiogroup" aria-label="Je cherche">
                {ORDRE_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={famille === t}
                    onClick={() => setFamille(famille === t ? "tout" : t)}
                    className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold shadow-douce ${
                      famille === t ? "border-transparent text-white" : "border-sable-fonce bg-papier text-encre"
                    }`}
                    style={famille === t ? { background: TYPES[t].couleur } : undefined}
                  >
                    <span style={{ color: famille === t ? "#fff" : TYPES[t].couleur }}>
                      <Icone nom={TYPES[t].icone} className="h-3.5 w-3.5" />
                    </span>
                    {TYPES[t].court}
                  </button>
                ))}
              </div>
              )}
              <div className="sans-barre pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1" role="group" aria-label="Pour quel besoin ?">
                {quand !== "tout" && (
                  <button
                    type="button"
                    onClick={() => setQuand("tout")}
                    className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-nuit px-2.5 py-1 text-[12px] font-semibold text-white shadow-douce"
                    aria-label={`Retirer le filtre : ${estJour(quand) ? quand : QUAND.find((x) => x.id === quand)?.libelle}`}
                  >
                    <Clock className="h-3.5 w-3.5 text-or" aria-hidden />
                    {estJour(quand) ? quand : QUAND.find((x) => x.id === quand)?.libelle}
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                )}
                {TOUTES_AIDES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={aides.includes(c)}
                    onClick={() => basculerAide(c)}
                    title={AIDES[c].libelle}
                    className={`${puce(aides.includes(c))} flex-shrink-0 px-2.5 py-1 text-[12px] shadow-douce`}
                  >
                    <span style={{ color: aides.includes(c) ? "#fff" : AIDES[c].color }}>
                      <Icone nom={AIDES[c].icone} className="h-3.5 w-3.5" />
                    </span>
                    {AIDES[c].court}
                  </button>
                ))}
              </div>
            </>
          )}
          {filtresOuverts && (
            <div className="animate-apparition pointer-events-auto flex max-h-[calc(100dvh_-_15rem)] flex-col gap-2 overflow-y-auto rounded-3xl border border-sable bg-papier p-3.5 shadow-2xl">
              {FILTRE_FAMILLES && (
                <>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Je cherche</p>
                  <div className="[&_button]:px-2.5 [&_button]:py-1">{choixFamille}</div>
                </>
              )}
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Pour quel besoin ?</p>
              {choixAidesTelephone}
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-encre-douce">Quand ?</p>
              {choixQuandTelephone}
              <div className="mt-1 flex items-center gap-3">
                {(nbFiltres > 0 || q) && (
                  <button type="button" onClick={reinitialiser} className="flex-shrink-0 px-1 text-sm font-semibold text-coeur">
                    Tout effacer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFiltresOuverts(false)}
                  className="flex-1 rounded-full bg-encre py-3 text-sm font-bold text-white"
                >
                  {filtres.length === 0 ? "Aucun lieu" : "Voir les lieux"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Boutons de la carte */}
        <div className="absolute right-3 top-[9.75rem] z-10 flex flex-col gap-2 lg:top-3">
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
          <div className="absolute left-1/2 top-[9.75rem] z-10 w-[min(22rem,calc(100%_-_6rem))] -translate-x-1/2 rounded-2xl bg-encre/90 px-4 py-2.5 text-center text-sm text-white shadow-douce lg:top-3">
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
                Voir la liste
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
          <div className={`absolute inset-0 z-[15] overflow-y-auto bg-creme px-4 pb-24 ${FILTRE_FAMILLES ? "pt-[10rem]" : "pt-[7.5rem]"} lg:hidden`}>
            {avecResume && <div className="-mt-2 mb-1">{resume}</div>}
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

/** La ligne d'état d'une action : ouverte en ce moment, bientôt, horaires du jour ou fermée. */
function EtatDuJour({ action, instant, variable }: { action: Maraude; instant: InstantParis; variable: boolean }) {
  const enCours = isEnCours(action, instant);
  const bientot = !enCours && commenceBientot(action, instant);
  let texte: string;
  let ferme = false;
  if (action.plages) {
    const plages = libellePlages(action, instant.jour);
    if (plages) texte = `${enCours ? "En ce moment" : bientot ? "Bientôt" : "Aujourd’hui"} · ${plages}`;
    else {
      texte = `Fermé aujourd’hui · ${resumeJours(action.jours)}`;
      ferme = true;
    }
  } else {
    texte = `${enCours ? "En ce moment · " : bientot ? "Bientôt · " : ""}${resumeJours(action.jours)} · ${plageHoraire(action)}`;
  }
  const couleur = enCours ? "text-sauge-fonce" : bientot ? "text-or-fonce" : ferme ? "text-encre-pale" : "text-encre-douce";
  const point = enCours ? "bg-[#3D9A5B]" : bientot ? "bg-or" : ferme ? "bg-sable-fonce" : "bg-encre-pale";
  return (
    <span className={`mt-1 flex items-start gap-1.5 text-sm font-semibold ${couleur}`}>
      <span className={`mt-[7px] h-2 w-2 flex-shrink-0 rounded-full ${point}`} aria-hidden />
      <span>
        {texte}
        {variable && <span className="font-normal text-encre-pale"> · lieu variable</span>}
      </span>
    </span>
  );
}

/** Une fiche de la liste, resserrée : nom, état du jour, organisme et public, besoins. */
/** Le public en bref : la première phrase, sans les parenthèses. */
function resumePublic(texte?: string): string {
  if (!texte) return "";
  return texte.split(/[.(;]/)[0].trim();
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
  const publicCourt = estAction(lieu) ? resumePublic(lieu.action.public) : "";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={actif || undefined}
      className={`block w-full px-4 py-3.5 text-left transition-colors ${actif ? "bg-or-pale" : "hover:bg-creme"}`}
    >
      <span className="flex items-start gap-2">
        <span className="min-w-0 flex-1 font-display text-base font-bold leading-snug text-encre">{lieu.titre}</span>
        {lieu.cle_quartier && (
          <span className="mt-0.5 flex-shrink-0 text-or" title="Lieu clé du quartier">
            <Star className="h-4 w-4 fill-current" aria-hidden />
            <span className="sr-only">Lieu clé</span>
          </span>
        )}
      </span>
      {(lieu.type === "besoin" || (lieu.type === "commerce" && lieu.commerce.exemple)) && (
        <span className="mt-1 flex flex-wrap gap-1.5">
          {lieu.type === "besoin" && (
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUTS_BESOIN[lieu.besoin.statut].classes}`}>
              {STATUTS_BESOIN[lieu.besoin.statut].libelle}
            </span>
          )}
          {lieu.type === "commerce" && lieu.commerce.exemple && <BadgeExemple />}
        </span>
      )}
      {estAction(lieu) && <EtatDuJour action={lieu.action} instant={instant} variable={!lieu.surLaCarte} />}
      {/* Entre-deux (choix de Carlito) : l'organisme et le public en version courte, sur deux lignes au plus. */}
      {(lieu.sousTitre !== lieu.titre || publicCourt) && (
        <span className="mt-0.5 line-clamp-2 text-sm text-encre-douce">
          {lieu.sousTitre !== lieu.titre && lieu.sousTitre}
          {publicCourt && (
            <span className="text-encre-pale">
              {lieu.sousTitre !== lieu.titre ? " · " : ""}Pour : {publicCourt}
            </span>
          )}
        </span>
      )}
      {lieu.aides.length > 0 && lieu.type !== "besoin" && (
        <span className="mt-2 flex flex-wrap gap-1" aria-label={`Répond à : ${lieu.aides.map((a) => AIDES[a].libelle).join(", ")}`}>
          {lieu.aides.map((a) => (
            <span key={a} className="inline-flex h-7 w-7 items-center justify-center rounded-full" style={{ background: AIDES[a].bg, color: AIDES[a].color }} title={AIDES[a].libelle}>
              <Icone nom={AIDES[a].icone} className="h-4 w-4" />
            </span>
          ))}
        </span>
      )}
      {distance && <span className="mt-1 block text-xs font-semibold text-or-fonce">{distance}</span>}
    </button>
  );
}
