"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Check, HandHeart, LocateFixed, Lock, MapPin, Megaphone, MessageCircle, Phone, RotateCcw, ShieldCheck, Users, X } from "lucide-react";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import { Champ, MessageErreur, MessageSucces, PotDeMiel, ZoneTexte } from "@/components/formulaires/Champs";
import { POUR_QUI, STATUTS_BESOIN, TYPES_BESOIN } from "@/data/besoins";
import { useIntervalleVisible, useMaintenant, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { ilYA } from "@/lib/format";
import { BOUTON_COEUR, BOUTON_PETIT, CARTE, ETIQUETTE, puce } from "@/lib/styles";
import { BesoinPublic, PourQui, StatutBesoin, SuiviSignalements, TypeBesoin } from "@/types/communaute";

interface Initial {
  version: number;
  /** Les besoins des structures (les seuls affichés à tous). */
  besoins: BesoinPublic[];
  /** Le nombre de signalements de personnes, suivis par les maraudes. */
  suivi: SuiviSignalements;
}

/** Un besoin tel que l'espace des maraudes le reçoit (avec le contact de qui a signalé). */
export type BesoinAffiche = BesoinPublic & { contactPrive?: string };

const TYPES_PERSONNE = (Object.keys(TYPES_BESOIN) as TypeBesoin[]).filter((t) => !TYPES_BESOIN[t].pourStructure);
const TYPES_STRUCTURE: TypeBesoin[] = ["dons", "benevoles", "repas", "vetements", "hygiene", "autre"];

export type Filtre = "actifs" | StatutBesoin | "tous";
export const FILTRES: { id: Filtre; libelle: string }[] = [
  { id: "actifs", libelle: "À suivre" },
  { id: "nouveau", libelle: "Nouveaux" },
  { id: "pris-en-charge", libelle: "Pris en charge" },
  { id: "resolu", libelle: "Résolus" },
];

const IDENTITE_VIDE = { nom: "" };

export default function EspaceBesoins({ initial }: { initial: Initial }) {
  const [version, setVersion] = useState(initial.version);
  const [besoins, setBesoins] = useState(initial.besoins);
  const [suivi, setSuivi] = useState(initial.suivi);
  const [filtre, setFiltre] = useState<Filtre>("actifs");
  const maintenant = useMaintenant();

  const rafraichir = useCallback(async () => {
    const r = await requete<{ version: number; inchange?: boolean; besoins?: BesoinPublic[]; suivi?: SuiviSignalements }>(`/api/besoins?v=${version}`);
    if (!r.ok || !r.donnees || r.donnees.inchange || !r.donnees.besoins) return;
    setVersion(r.donnees.version);
    setBesoins(r.donnees.besoins);
    if (r.donnees.suivi) setSuivi(r.donnees.suivi);
  }, [version]);
  useIntervalleVisible(rafraichir, 20_000);

  const remplacer = (b: BesoinPublic) => setBesoins((liste) => liste.map((x) => (x.id === b.id ? b : x)));

  const affiches = useMemo(
    () =>
      besoins.filter((b) =>
        filtre === "tous" ? true : filtre === "actifs" ? b.statut !== "resolu" : b.statut === filtre
      ),
    [besoins, filtre]
  );
  const compte = (f: Filtre) => besoins.filter((b) => (f === "actifs" ? b.statut !== "resolu" : b.statut === f)).length;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-start">
      <section aria-labelledby="titre-formulaire" className={`${CARTE} min-w-0 p-5 sm:p-8`}>
        <h2 id="titre-formulaire" className="flex items-center gap-2 font-display text-2xl font-semibold">
          <Megaphone className="h-6 w-6 text-coeur" aria-hidden />
          Signaler un besoin
        </h2>
        <p className="mt-2 text-encre-douce">
          Pour une personne, votre signalement part directement aux maraudes du quartier : elles seules le voient, avec le
          lieu. Pour une structure, le besoin est affiché à tous, pour que voisins et donateurs puissent aider.
        </p>
        <div className="mt-6">
          <FormulaireBesoin
            onAjout={(b) => setBesoins((l) => [b, ...l.filter((x) => x.id !== b.id)])}
            onTransmis={() => setSuivi((s) => ({ ...s, nouveaux: s.nouveaux + 1 }))}
          />
        </div>
      </section>

      <section id="fil-besoins" aria-labelledby="titre-fil" className="min-w-0 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="titre-fil" className="font-display text-2xl font-semibold">
            Ce qui manque aux structures
          </h2>
          <Link href="/carte?couche=besoin" className={BOUTON_PETIT}>
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            Sur la carte
          </Link>
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-creme-fonce p-4 text-sm leading-relaxed text-encre-douce">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-sauge" aria-hidden />
          <div>
            <p className="font-bold text-encre">
              Signalements de personnes : {suivi.nouveaux} en attente, {suivi.enCours} pris en charge
            </p>
            <p className="mt-0.5">Ils ne sont visibles que par les maraudes du quartier, jamais en public.</p>
            <Link href="/espace-maraudes" className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
              <Lock className="h-3.5 w-3.5" aria-hidden />
              Vous êtes une maraude ? Ouvrir votre espace
            </Link>
          </div>
        </div>
        <div className="sans-barre -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTRES.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)} className={`${puce(filtre === f.id)} flex-shrink-0`}>
              {f.libelle}
              <span className={filtre === f.id ? "text-white/70" : "text-encre-pale"}>{compte(f.id)}</span>
            </button>
          ))}
        </div>
        <ul className="mt-5 flex flex-col gap-3" aria-live="polite">
          {affiches.length === 0 && (
            <li className="rounded-3xl border border-dashed border-sable-fonce p-8 text-center text-encre-douce">
              {filtre === "actifs"
                ? "Aucune structure n’a signalé de manque en ce moment."
                : "Rien à afficher ici."}
            </li>
          )}
          {affiches.map((b) => (
            <li key={b.id}>
              <CarteBesoin besoin={b} maintenant={maintenant} onMaj={remplacer} onMasque={() => setBesoins((l) => l.filter((x) => x.id !== b.id))} />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-encre-pale">Les besoins disparaissent du fil au bout de 7 jours.</p>
      </section>
    </div>
  );
}

function FormulaireBesoin({ onAjout, onTransmis }: { onAjout: (b: BesoinPublic) => void; onTransmis: () => void }) {
  const [pourQui, setPourQui] = useState<PourQui>("personne-rencontree");
  const [types, setTypes] = useState<TypeBesoin[]>([]);
  const [lieu, setLieu] = useState("");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [etatGeo, setEtatGeo] = useState<string | null>(null);
  const [urgence, setUrgence] = useState<"aujourdhui" | "cette-semaine">("aujourdhui");
  const [description, setDescription] = useState("");
  const [personnes, setPersonnes] = useState("");
  const [contact, setContact] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<"structure" | "personne" | null>(null);

  const typesProposes = pourQui === "structure" ? TYPES_STRUCTURE : TYPES_PERSONNE;

  const localiser = () => {
    if (!("geolocation" in navigator)) {
      setEtatGeo("La localisation n’est pas disponible sur cet appareil.");
      return;
    }
    setEtatGeo("Recherche de la position…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        // Arrondie à ~100 m : on ne transmet jamais la position exacte d'une personne.
        setPosition({ lat: Math.round(p.coords.latitude * 1000) / 1000, lng: Math.round(p.coords.longitude * 1000) / 1000 });
        setEtatGeo(null);
      },
      () => setEtatGeo("Position indisponible : décrivez simplement le lieu."),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 }
    );
  };

  const reinitialiser = () => {
    setTypes([]);
    setLieu("");
    setPosition(null);
    setDescription("");
    setPersonnes("");
    setSucces(null);
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (types.length === 0) {
      setErreur("Indiquez au moins un besoin.");
      return;
    }
    setEnvoi(true);
    const r = await requete<{ besoin?: BesoinPublic; transmis?: boolean }>("/api/besoins", {
      corps: {
        types: types.filter((t) => typesProposes.includes(t)),
        pourQui,
        lieu,
        lat: position?.lat,
        lng: position?.lng,
        description,
        personnes: personnes ? Number(personnes) : undefined,
        urgence,
        contact,
        site,
      },
    });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’envoi a échoué.");
      return;
    }
    if (r.donnees?.besoin) onAjout(r.donnees.besoin);
    if (r.donnees?.transmis) onTransmis();
    setSucces(r.donnees?.transmis ? "personne" : "structure");
  };

  if (succes) {
    return (
      <div className="flex flex-col gap-4">
        {succes === "personne" ? (
          <MessageSucces titre="Merci, c’est transmis aux maraudes.">
            Les maraudes du quartier le reçoivent dans leur espace, et celles qui sortent ce soir sont prévenues. Si la
            situation s’aggrave, appelez le 115.
          </MessageSucces>
        ) : (
          <MessageSucces titre="Merci, c’est affiché.">
            Votre besoin est visible par les voisins, donateurs et acteurs du quartier.
          </MessageSucces>
        )}
        <button type="button" onClick={reinitialiser} className={`${BOUTON_PETIT} self-start`}>
          Signaler un autre besoin
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="relative flex flex-col gap-6">
      <PotDeMiel valeur={site} onValeur={setSite} />

      <fieldset>
        <legend className={ETIQUETTE}>Pour qui ?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Object.keys(POUR_QUI) as PourQui[]).map((p) => (
            <label
              key={p}
              className={`flex cursor-pointer flex-col rounded-2xl border p-3 transition-colors ${
                pourQui === p ? "border-coeur bg-coeur-pale" : "border-sable-fonce bg-papier hover:border-or"
              }`}
            >
              <input
                type="radio"
                name="pour-qui"
                value={p}
                checked={pourQui === p}
                onChange={() => {
                  setPourQui(p);
                  setTypes([]);
                }}
                className="sr-only"
              />
              <span className="text-sm font-bold text-encre">{POUR_QUI[p].libelle}</span>
              <span className="mt-0.5 text-xs leading-snug text-encre-douce">{POUR_QUI[p].aide}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={ETIQUETTE}>De quoi a-t-on besoin ?</legend>
        <div className="flex flex-wrap gap-2">
          {typesProposes.map((t) => {
            const actif = types.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={actif}
                onClick={() => setTypes((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))}
                className={puce(actif)}
              >
                {actif && <Check className="h-3.5 w-3.5" aria-hidden />}
                {TYPES_BESOIN[t].libelle}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <Champ
          etiquette="Où ?"
          valeur={lieu}
          onValeur={setLieu}
          required
          minLength={3}
          maxLength={140}
          placeholder="Ex. : sous les arcades de la rue de Rivoli, côté Châtelet"
          aide="Un repère suffit. Pas de description physique de la personne."
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {position ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-sauge-pale px-3 py-1.5 text-sm font-semibold text-sauge">
              <LocateFixed className="h-3.5 w-3.5" aria-hidden />
              Position ajoutée (à ~100 m près)
              <button type="button" onClick={() => setPosition(null)} aria-label="Retirer la position" className="text-sauge/70 hover:text-sauge">
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ) : (
            <button type="button" onClick={localiser} className={BOUTON_PETIT}>
              <LocateFixed className="h-3.5 w-3.5" aria-hidden />
              Ajouter ma position approximative
            </button>
          )}
          {etatGeo && <span className="text-sm text-encre-pale">{etatGeo}</span>}
        </div>
      </div>

      <fieldset>
        <legend className={ETIQUETTE}>Pour quand ?</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["aujourdhui", "Aujourd’hui"],
              ["cette-semaine", "Cette semaine"],
            ] as const
          ).map(([id, libelle]) => (
            <button key={id} type="button" aria-pressed={urgence === id} onClick={() => setUrgence(id)} className={puce(urgence === id)}>
              {libelle}
            </button>
          ))}
        </div>
      </fieldset>

      <ZoneTexte
        etiquette="La situation en quelques mots"
        valeur={description}
        onValeur={setDescription}
        required
        minLength={5}
        max={600}
        placeholder="Ex. : un homme âgé dort ici depuis trois nuits, il n’a pas de couverture et accepte volontiers un café."
        aide="Ni nom, ni photo, ni information de santé : seulement ce qui aide à agir."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Champ etiquette="Nombre de personnes" facultatif type="number" min={1} max={99} inputMode="numeric" valeur={personnes} onValeur={setPersonnes} />
        <Champ
          etiquette="Pour vous recontacter"
          facultatif
          valeur={contact}
          onValeur={setContact}
          maxLength={120}
          aide={pourQui === "structure" ? "E-mail ou téléphone, visible seulement par l’équipe." : "E-mail ou téléphone, visible seulement par les maraudes."}
        />
      </div>

      <MessageErreur>{erreur}</MessageErreur>
      <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} self-start`}>
        <Megaphone className="h-4 w-4" aria-hidden />
        {envoi ? "Envoi…" : "Envoyer le signalement"}
      </button>
      <p className="text-xs leading-relaxed text-encre-douce">
        Ce canal n’est pas un service d’urgence : si une vie est en danger, appelez le{" "}
        <a href="tel:115" className="font-bold text-coeur underline-offset-2 hover:underline">115</a>, le{" "}
        <a href="tel:15" className="font-bold text-coeur underline-offset-2 hover:underline">15</a> ou le{" "}
        <a href="tel:112" className="font-bold text-coeur underline-offset-2 hover:underline">112</a>.
      </p>
    </form>
  );
}

export function CarteBesoin({
  besoin: b,
  maintenant,
  onMaj,
  onMasque,
  jeton,
}: {
  besoin: BesoinAffiche;
  maintenant: number | null;
  onMaj: (b: BesoinAffiche) => void;
  onMasque: () => void;
  /** Code de l'espace des maraudes : ouvre la gestion des signalements de personnes. */
  jeton?: string;
}) {
  const [identite, setIdentite] = useStockageLocal("cdp-identite-besoins", IDENTITE_VIDE);
  const [priseEnCharge, setPriseEnCharge] = useState(false);
  const [par, setPar] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const valeurPar = par ?? identite.nom;

  const agir = async (action: "prendre" | "resoudre" | "rouvrir") => {
    setEnvoi(true);
    setErreur(null);
    const r = await requete<{ besoin: BesoinAffiche }>(`/api/besoins/${b.id}`, {
      methode: "PATCH",
      corps: { action, par: action === "prendre" ? valeurPar : undefined },
      jeton,
    });
    setEnvoi(false);
    if (!r.ok || !r.donnees?.besoin) {
      setErreur(r.erreur ?? "La mise à jour a échoué.");
      return;
    }
    if (action === "prendre" && valeurPar) setIdentite({ nom: valeurPar });
    setPriseEnCharge(false);
    onMaj(r.donnees.besoin);
  };

  return (
    <article id={`besoin-${b.id}`} className={`scroll-mt-24 rounded-3xl border bg-papier p-5 shadow-douce ${b.statut === "resolu" ? "border-sable opacity-75" : b.urgence === "aujourdhui" && b.statut === "nouveau" ? "border-coeur/40" : "border-sable"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUTS_BESOIN[b.statut].classes}`}>{STATUTS_BESOIN[b.statut].libelle}</span>
        {b.statut !== "resolu" && (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${b.urgence === "aujourdhui" ? "bg-coeur text-white" : "bg-creme-fonce text-encre-douce"}`}>
            {b.urgence === "aujourdhui" ? "Aujourd’hui" : "Cette semaine"}
          </span>
        )}
        <span className="ml-auto text-xs text-encre-pale">{maintenant ? ilYA(b.creeLe, maintenant) : ""}</span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {b.types.map((t) => (
          <li key={t} className="rounded-full bg-coeur-pale px-2.5 py-1 text-xs font-bold text-coeur-fonce">
            {TYPES_BESOIN[t].libelle}
          </li>
        ))}
      </ul>
      <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-encre">{b.description}</p>
      <div className="mt-3 flex flex-col gap-1 text-sm text-encre-douce">
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
          <span>
            {b.lieu}
            {b.lat !== undefined && b.lng !== undefined && (
              jeton ? (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=18/${b.lat}/${b.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 font-semibold text-coeur hover:underline"
                >
                  plan (à ~100 m près)
                </a>
              ) : (
                <Link href={`/carte?besoin=${b.id}`} className="ml-2 font-semibold text-coeur hover:underline">
                  carte
                </Link>
              )
            )}
          </span>
        </p>
        {b.personnes ? (
          <p className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-or-fonce" aria-hidden />
            {b.personnes} personne{b.personnes > 1 ? "s" : ""}
          </p>
        ) : null}
        <p className="text-xs text-encre-pale">{b.pourQui === "structure" ? "Besoin d’une structure du quartier" : b.pourQui === "moi" ? "Signalé par la personne elle-même" : "Signalé par un passant ou un voisin"}</p>
        {jeton && b.contactPrive && (
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 text-or-fonce" aria-hidden />
            Pour rappeler qui a signalé : <span className="font-semibold text-encre">{b.contactPrive}</span>
          </p>
        )}
        {b.statut !== "nouveau" && b.priseEnChargePar && (
          <p className="flex items-center gap-2 font-semibold text-sauge">
            <HandHeart className="h-3.5 w-3.5" aria-hidden />
            {b.statut === "resolu" ? "Résolu" : "Pris en charge"} par {b.priseEnChargePar}
          </p>
        )}
      </div>

      {priseEnCharge && (
        <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-creme p-3 sm:flex-row sm:items-end">
          <Champ
            etiquette="Qui s’en occupe ?"
            facultatif
            valeur={valeurPar}
            onValeur={setPar}
            maxLength={60}
            placeholder="Votre prénom ou votre structure"
            className="flex-1"
          />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => agir("prendre")} className={`${BOUTON_COEUR} px-4 py-2.5 text-sm`}>
              Confirmer
            </button>
            <button type="button" onClick={() => setPriseEnCharge(false)} className={BOUTON_PETIT}>
              Annuler
            </button>
          </div>
        </div>
      )}
      <MessageErreur>{erreur}</MessageErreur>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sable pt-3">
        {b.statut === "nouveau" && !priseEnCharge && (
          <button type="button" onClick={() => setPriseEnCharge(true)} className={`${BOUTON_PETIT} border-coeur/40 text-coeur`}>
            <HandHeart className="h-3.5 w-3.5" aria-hidden />
            Je m’en occupe
          </button>
        )}
        {b.statut !== "resolu" && (
          <button type="button" disabled={envoi} onClick={() => agir("resoudre")} className={BOUTON_PETIT}>
            <Check className="h-3.5 w-3.5" aria-hidden />
            C’est résolu
          </button>
        )}
        {b.statut !== "nouveau" && (
          <button type="button" disabled={envoi} onClick={() => agir("rouvrir")} className={BOUTON_PETIT}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Rouvrir
          </button>
        )}
        {jeton ? (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Signalement Cœur de Paris : ${b.types.map((t) => TYPES_BESOIN[t].libelle.toLowerCase()).join(", ")}. Où : ${b.lieu}. ${b.description}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BOUTON_PETIT} ml-auto`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden />
            Transmettre à mon équipe
          </a>
        ) : (
          <span className="ml-auto">
            <BoutonSignalerAbus type="besoin" id={b.id} onSignale={onMasque} />
          </span>
        )}
      </div>
    </article>
  );
}
