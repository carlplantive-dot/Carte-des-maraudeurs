"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, Check, Lock, LogOut, Mail, Megaphone, RefreshCw } from "lucide-react";
import { Champ, MessageErreur, MessageSucces } from "@/components/formulaires/Champs";
import { BesoinAffiche, CarteBesoin, FILTRES, Filtre } from "@/components/communaute/EspaceBesoins";
import { useIntervalleVisible, useMaintenant } from "@/lib/client/hooks";
import { requete, type Reponse } from "@/lib/client/requete";
import { BOUTON_COEUR, BOUTON_PETIT, CARTE, CHAMP, ETIQUETTE, puce } from "@/lib/styles";
import { JOURS } from "@/lib/time";
import { Jour } from "@/types/maraude";

interface Donnees {
  version: number;
  besoins: BesoinAffiche[];
  alertes: boolean;
  abonnes: number;
}

const CLE_CODE = "cdp-code-maraudes";

function lireCode(): string | null {
  try {
    return localStorage.getItem(CLE_CODE);
  } catch {
    return null;
  }
}

function memoriserCode(code: string | null) {
  try {
    if (code) localStorage.setItem(CLE_CODE, code);
    else localStorage.removeItem(CLE_CODE);
  } catch {
    // stockage indisponible : il faudra ressaisir le code
  }
}

/**
 * L'espace des maraudes : les signalements de personnes (jamais publics),
 * la prise en charge, et l'inscription aux alertes par e-mail.
 */
export default function EspaceMaraudes({ desabonnement }: { desabonnement?: "ok" | "erreur" }) {
  const [code, setCode] = useState<string | null>(null);
  const [saisie, setSaisie] = useState("");
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [filtre, setFiltre] = useState<Filtre>("actifs");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const maintenant = useMaintenant();

  const appliquer = useCallback((c: string, r: Reponse<Donnees & { inchange?: boolean }>) => {
    setChargement(false);
    if (!r.ok || !r.donnees) {
      if (r.statut === 401 || r.statut === 503) {
        setErreur(r.erreur ?? "Accès refusé.");
        setCode(null);
        setDonnees(null);
        memoriserCode(null);
      }
      return;
    }
    setErreur(null);
    setCode(c);
    memoriserCode(c);
    if (!r.donnees.inchange) setDonnees(r.donnees);
  }, []);

  const charger = useCallback(
    async (c: string, version?: number) => {
      appliquer(c, await requete<Donnees & { inchange?: boolean }>(`/api/espace-maraudes${version !== undefined ? `?v=${version}` : ""}`, { jeton: c }));
    },
    [appliquer]
  );

  // Le code reste mémorisé sur le téléphone de l'équipe.
  useEffect(() => {
    const memorise = lireCode();
    if (!memorise) return;
    let actif = true;
    requete<Donnees>("/api/espace-maraudes", { jeton: memorise }).then((r) => {
      if (actif) appliquer(memorise, r);
    });
    return () => {
      actif = false;
    };
  }, [appliquer]);

  useIntervalleVisible(() => {
    if (code && donnees) void charger(code, donnees.version);
  }, 20_000, !!code);

  const affiches = useMemo(
    () =>
      (donnees?.besoins ?? []).filter((b) =>
        filtre === "tous" ? true : filtre === "actifs" ? b.statut !== "resolu" : b.statut === filtre
      ),
    [donnees, filtre]
  );
  const compte = (f: Filtre) => (donnees?.besoins ?? []).filter((b) => (f === "actifs" ? b.statut !== "resolu" : b.statut === f)).length;

  if (!code || !donnees) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-14">
        {desabonnement && <Desabonnement etat={desabonnement} />}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!saisie.trim()) return;
            setChargement(true);
            void charger(saisie.trim());
          }}
          className={`${CARTE} flex flex-col gap-4 p-6`}
        >
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Lock className="h-5 w-5 text-coeur" aria-hidden />
            Espace des maraudes
          </h1>
          <p className="text-sm leading-relaxed text-encre-douce">
            Les signalements de personnes du quartier arrivent ici, avec le lieu. Ils ne sont jamais publics. Saisissez le
            code partagé entre les maraudes : demandez-le à l’équipe de Cœur de Paris.
          </p>
          <label>
            <span className="sr-only">Code des maraudes</span>
            <input type="password" value={saisie} onChange={(e) => setSaisie(e.target.value)} className={CHAMP} autoComplete="current-password" placeholder="Code des maraudes" />
          </label>
          <MessageErreur>{erreur}</MessageErreur>
          <button type="submit" disabled={chargement} className={BOUTON_COEUR}>
            {chargement ? "Vérification…" : "Entrer"}
          </button>
          <p className="text-xs text-encre-pale">
            Vous avez croisé quelqu’un qui a besoin d’aide ?{" "}
            <Link href="/signaler" className="font-semibold text-coeur hover:underline">
              Signalez-le ici
            </Link>
            .
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {desabonnement && <Desabonnement etat={desabonnement} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-coeur">Réservé aux maraudes</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Les signalements du quartier</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setChargement(true);
              void charger(code);
            }}
            className={BOUTON_PETIT}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${chargement ? "animate-spin" : ""}`} aria-hidden />
            Actualiser
          </button>
          <button
            type="button"
            onClick={() => {
              memoriserCode(null);
              setCode(null);
              setDonnees(null);
              setSaisie("");
            }}
            className={BOUTON_PETIT}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            Quitter
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section aria-label="Signalements">
          <div className="sans-barre -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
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
                {filtre === "actifs" ? "Aucun signalement en attente. Merci à vous qui veillez !" : "Rien à afficher ici."}
              </li>
            )}
            {affiches.map((b) => (
              <li key={b.id}>
                <CarteBesoin
                  besoin={b}
                  maintenant={maintenant}
                  jeton={code}
                  onMaj={(maj) => setDonnees((d) => (d ? { ...d, besoins: d.besoins.map((x) => (x.id === maj.id ? maj : x)) } : d))}
                  onMasque={() => undefined}
                />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-encre-pale">Les signalements restent ici 7 jours. La position est arrondie à ~100 m.</p>
        </section>

        <aside className="flex flex-col gap-4">
          <InscriptionAlertes code={code} alertes={donnees.alertes} abonnes={donnees.abonnes} />
          <div className="rounded-3xl bg-creme-fonce p-5 text-sm leading-relaxed text-encre-douce">
            <p className="flex items-center gap-2 font-bold text-encre">
              <Megaphone className="h-4 w-4 text-coeur" aria-hidden />
              Bon à savoir
            </p>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5">
              <li>« Je m’en occupe » prévient les autres maraudes : personne ne passe deux fois pour rien.</li>
              <li>« Transmettre à mon équipe » prépare un message WhatsApp, sans le lien vers cet espace.</li>
              <li>Le code d’accès est partagé : ne le publiez pas.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Desabonnement({ etat }: { etat: "ok" | "erreur" }) {
  return (
    <div className="mb-6">
      {etat === "ok" ? (
        <MessageSucces titre="C’est fait.">Vous ne recevrez plus les alertes par e-mail.</MessageSucces>
      ) : (
        <MessageErreur>Ce lien de désabonnement n’est pas valide. Écrivez à l’équipe de Cœur de Paris.</MessageErreur>
      )}
    </div>
  );
}

function InscriptionAlertes({ code, alertes, abonnes }: { code: string; alertes: boolean; abonnes: number }) {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [jours, setJours] = useState<Jour[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (jours.length === 0) {
      setErreur("Cochez au moins un jour de sortie.");
      return;
    }
    setEnvoi(true);
    const r = await requete("/api/espace-maraudes", { jeton: code, corps: { nom, email, jours } });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’inscription a échoué.");
      return;
    }
    setSucces(true);
  };

  return (
    <section className={`${CARTE} p-5`} aria-labelledby="titre-alertes">
      <h2 id="titre-alertes" className="flex items-center gap-2 font-display text-xl font-semibold">
        <BellRing className="h-5 w-5 text-or-fonce" aria-hidden />
        Être prévenu par e-mail
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-encre-douce">
        Les jours où votre équipe sort, vous recevez chaque nouveau signalement, et vers 17 h un récapitulatif de ce qui
        attend encore.
        {abonnes > 0 && ` ${abonnes} équipe${abonnes > 1 ? "s" : ""} déjà inscrite${abonnes > 1 ? "s" : ""}.`}
      </p>
      {!alertes && (
        <p className="mt-3 rounded-xl bg-or-pale px-3 py-2 text-xs leading-relaxed text-or-fonce">
          L’envoi des e-mails n’est pas encore branché : inscrivez-vous déjà, les alertes partiront dès qu’il le sera.
        </p>
      )}
      {succes ? (
        <div className="mt-4">
          <MessageSucces titre="C’est noté.">Chaque e-mail contient un lien pour se désinscrire.</MessageSucces>
        </div>
      ) : (
        <form onSubmit={envoyer} className="mt-4 flex flex-col gap-4">
          <Champ etiquette="Votre maraude" valeur={nom} onValeur={setNom} required minLength={2} maxLength={80} placeholder="Ex. : Maraude de Saint-Eustache" />
          <Champ etiquette="E-mail" type="email" valeur={email} onValeur={setEmail} required maxLength={120} placeholder="equipe@exemple.fr" />
          <fieldset>
            <legend className={ETIQUETTE}>Les jours où vous sortez</legend>
            <div className="flex flex-wrap gap-1.5">
              {JOURS.map((j) => {
                const actif = jours.includes(j);
                return (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setJours((l) => (l.includes(j) ? l.filter((x) => x !== j) : [...l, j]))}
                    className={`${puce(actif)} px-3 py-1.5`}
                  >
                    {actif && <Check className="h-3.5 w-3.5" aria-hidden />}
                    {j.slice(0, 3)}.
                  </button>
                );
              })}
            </div>
          </fieldset>
          <MessageErreur>{erreur}</MessageErreur>
          <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} self-start px-4 py-2.5 text-sm`}>
            <Mail className="h-4 w-4" aria-hidden />
            {envoi ? "Inscription…" : "M’inscrire"}
          </button>
        </form>
      )}
    </section>
  );
}
