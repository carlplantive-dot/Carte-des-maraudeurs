"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Download, Eye, EyeOff, Lock, LogOut, RefreshCw, Send, Trash2, X } from "lucide-react";
import { LogoEnLigne } from "@/components/brand/Logo";
import { MessageErreur } from "@/components/formulaires/Champs";
import { CANAUX } from "@/data/canaux";
import { ROLES_NOEL } from "@/data/noel";
import { DISPONIBILITES, ENVIES, RYTHMES } from "@/data/engagement";
import { POUR_QUI, STATUTS_BESOIN, TYPES_BESOIN } from "@/data/besoins";
import { MOTIFS_CORRECTION } from "@/data/corrections";
import { OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { requete, type Reponse } from "@/lib/client/requete";
import { dateLongue } from "@/lib/format";
import { BOUTON_COEUR, BOUTON_PETIT, CHAMP, puce } from "@/lib/styles";
import { AbonneAlertes, Besoin, CanalId, CommercePropose, Correction, Engagement, InscriptionNoel, Intention, Message } from "@/types/communaute";

interface Tableau {
  stockage: { moteur: string; persistant: boolean };
  messages: Record<CanalId, Message[]>;
  besoins: Besoin[];
  intentions: Intention[];
  commerces: CommercePropose[];
  noel: InscriptionNoel[];
  engagements?: Engagement[];
  corrections?: Correction[];
  abonnes?: AbonneAlertes[];
}

type Onglet = "signales" | "erreurs" | "besoins" | "messages" | "intentions" | "commerces" | "noel" | "engagements" | "publier";
type TypeContenu = "message" | "besoin" | "intention" | "commerce" | "noel" | "engagement" | "correction" | "abonne";

const CLE_SESSION = "cdp-jeton-moderation";

function lireJetonSession(): string | null {
  try {
    return sessionStorage.getItem(CLE_SESSION);
  } catch {
    return null;
  }
}

function csv(inscriptions: InscriptionNoel[]): string {
  const echapper = (v?: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const lignes = inscriptions.map((i) =>
    [dateLongue(i.creeLe), i.prenom, i.nom, i.email, i.telephone, i.roles.map((r) => ROLES_NOEL[r].libelle).join(" / "), i.message]
      .map(echapper)
      .join(";")
  );
  return ["Date;Prénom;Nom;E-mail;Téléphone;Participation;Message", ...lignes].join("\n");
}

function csvEngagements(engagements: Engagement[]): string {
  const echapper = (v?: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const lignes = engagements.map((e) =>
    [
      dateLongue(e.creeLe),
      e.prenom,
      e.email,
      e.telephone,
      e.envies.map((x) => ENVIES[x]).join(" / "),
      e.disponibilites.map((x) => DISPONIBILITES[x]).join(" / "),
      RYTHMES[e.rythme],
      e.dejaBenevole ? "Oui" : "Non",
      e.actionNom ? `${e.actionNom} (${e.association})` : "",
      e.message,
    ]
      .map(echapper)
      .join(";")
  );
  return ["Date;Prénom;E-mail;Téléphone;Envies;Disponibilités;Rythme;Déjà bénévole;Action;Message", ...lignes].join("\n");
}

function telecharger(nom: string, contenu: string) {
  const blob = new Blob([`\uFEFF${contenu}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Moderation() {
  const [jeton, setJeton] = useState<string | null>(null);
  const [saisie, setSaisie] = useState("");
  const [tableau, setTableau] = useState<Tableau | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("signales");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const appliquer = useCallback((j: string, r: Reponse<Tableau>) => {
    setChargement(false);
    if (!r.ok || !r.donnees) {
      setErreur(r.erreur ?? "Accès refusé.");
      setJeton(null);
      try {
        sessionStorage.removeItem(CLE_SESSION);
      } catch {
        // ignoré
      }
      return;
    }
    setErreur(null);
    setJeton(j);
    setTableau(r.donnees);
    try {
      sessionStorage.setItem(CLE_SESSION, j);
    } catch {
      // ignoré
    }
  }, []);

  const charger = useCallback(
    async (j: string) => {
      setChargement(true);
      appliquer(j, await requete<Tableau>("/api/admin", { jeton: j }));
    },
    [appliquer]
  );

  // Reconnexion automatique pendant la session du navigateur.
  useEffect(() => {
    const memorise = lireJetonSession();
    if (!memorise) return;
    let actif = true;
    requete<Tableau>("/api/admin", { jeton: memorise }).then((r) => {
      if (actif) appliquer(memorise, r);
    });
    return () => {
      actif = false;
    };
  }, [appliquer]);

  const agir = async (action: string, type: TypeContenu | undefined, id: string | undefined, canal?: CanalId, texte?: string) => {
    if (!jeton) return false;
    if (action === "supprimer" && !window.confirm("Supprimer définitivement ce contenu ?")) return false;
    const r = await requete("/api/admin", { jeton, corps: { action, type, id, canal, texte } });
    if (!r.ok) {
      setErreur(r.erreur ?? "L’action a échoué.");
      return false;
    }
    await charger(jeton);
    return true;
  };

  const signales = useMemo(() => {
    if (!tableau) return [];
    const liste: { type: TypeContenu; id: string; canal?: CanalId; texte: string; auteur?: string; creeLe: string; masque?: boolean; signalements: number }[] = [];
    for (const [canal, messages] of Object.entries(tableau.messages) as [CanalId, Message[]][]) {
      for (const m of messages)
        if (m.masque || (m.signalements ?? 0) > 0)
          liste.push({ type: "message", id: m.id, canal, texte: m.texte, auteur: m.auteur, creeLe: m.creeLe, masque: m.masque, signalements: m.signalements ?? 0 });
    }
    for (const b of tableau.besoins)
      if (b.masque || (b.signalements ?? 0) > 0)
        liste.push({ type: "besoin", id: b.id, texte: `${b.lieu} — ${b.description}`, creeLe: b.creeLe, masque: b.masque, signalements: b.signalements ?? 0 });
    for (const i of tableau.intentions)
      if (i.masque || (i.signalements ?? 0) > 0)
        liste.push({ type: "intention", id: i.id, texte: i.texte, auteur: i.prenom, creeLe: i.creeLe, masque: i.masque, signalements: i.signalements ?? 0 });
    return liste.sort((a, b) => b.signalements - a.signalements);
  }, [tableau]);

  if (!jeton || !tableau) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
        <Link href="/" className="self-center">
          <LogoEnLigne fond="clair" />
        </Link>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim()) void charger(saisie.trim());
          }}
          className="mt-10 flex flex-col gap-4 rounded-3xl border border-sable bg-papier p-6 shadow-douce"
        >
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Lock className="h-5 w-5 text-coeur" aria-hidden />
            Espace de modération
          </h1>
          <p className="text-sm text-encre-douce">Réservé à l’équipe de Cœur de Paris. Saisissez le code d’accès (variable ADMIN_TOKEN).</p>
          <label>
            <span className="sr-only">Code d’accès</span>
            <input type="password" value={saisie} onChange={(e) => setSaisie(e.target.value)} className={CHAMP} autoComplete="current-password" placeholder="Code d’accès" />
          </label>
          <MessageErreur>{erreur}</MessageErreur>
          <button type="submit" disabled={chargement} className={BOUTON_COEUR}>
            {chargement ? "Vérification…" : "Entrer"}
          </button>
        </form>
      </div>
    );
  }

  const engagements = tableau.engagements ?? [];
  const corrections = tableau.corrections ?? [];
  const abonnes = tableau.abonnes ?? [];
  const aCorriger = corrections.filter((c) => !c.traitee).length;
  const enAttente = tableau.commerces.filter((c) => c.statut === "en-attente").length;
  const ONGLETS: { id: Onglet; libelle: string; n?: number }[] = [
    { id: "signales", libelle: "À modérer", n: signales.length },
    { id: "erreurs", libelle: "Erreurs sur les fiches", n: aCorriger },
    { id: "besoins", libelle: "Besoins", n: tableau.besoins.length },
    { id: "messages", libelle: "Messages", n: Object.values(tableau.messages).reduce((n, l) => n + l.length, 0) },
    { id: "intentions", libelle: "Intentions", n: tableau.intentions.length },
    { id: "commerces", libelle: "Commerces", n: enAttente || undefined },
    { id: "noel", libelle: "Noël", n: tableau.noel.length },
    { id: "engagements", libelle: "Engagements", n: engagements.length },
    { id: "publier", libelle: "Publier" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/">
          <LogoEnLigne fond="clair" />
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={() => charger(jeton)} className={BOUTON_PETIT}>
            <RefreshCw className={`h-3.5 w-3.5 ${chargement ? "animate-spin" : ""}`} aria-hidden />
            Actualiser
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.removeItem(CLE_SESSION);
              } catch {
                // ignoré
              }
              setJeton(null);
              setTableau(null);
              setSaisie("");
            }}
            className={BOUTON_PETIT}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            Quitter
          </button>
        </div>
      </div>

      <h1 className="mt-6 font-display text-3xl font-semibold">Modération</h1>
      <p className={`mt-2 text-sm ${tableau.stockage.persistant ? "text-sauge" : "font-semibold text-coeur"}`}>
        Stockage : {tableau.stockage.moteur}
        {tableau.stockage.persistant
          ? " (persistant)"
          : " — NON persistant : configurez Upstash Redis (KV_REST_API_URL / KV_REST_API_TOKEN) pour conserver les contributions."}
      </p>
      <div className="mt-3">
        <MessageErreur>{erreur}</MessageErreur>
      </div>

      <div className="sans-barre -mx-1 mt-6 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {ONGLETS.map((o) => (
          <button key={o.id} type="button" aria-pressed={onglet === o.id} onClick={() => setOnglet(o.id)} className={`${puce(onglet === o.id)} flex-shrink-0`}>
            {o.libelle}
            {o.n !== undefined && <span className={onglet === o.id ? "text-white/70" : "text-encre-pale"}>{o.n}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {onglet === "signales" &&
          (signales.length === 0 ? (
            <Vide>Aucun contenu signalé. </Vide>
          ) : (
            <ul className="flex flex-col gap-3">
              {signales.map((s) => (
                <Ligne
                  key={`${s.type}-${s.id}`}
                  titre={`${s.type === "message" ? `Message · #${CANAUX[s.canal!].nom}` : s.type === "besoin" ? "Besoin" : "Intention"}${s.auteur ? ` · ${s.auteur}` : ""}`}
                  date={s.creeLe}
                  texte={s.texte}
                  etiquettes={[`${s.signalements} signalement${s.signalements > 1 ? "s" : ""}`, ...(s.masque ? ["Masqué"] : [])]}
                >
                  <BoutonsVisibilite masque={s.masque} onAction={(a) => agir(a, s.type, s.id, s.canal)} />
                </Ligne>
              ))}
            </ul>
          ))}

        {onglet === "erreurs" &&
          (corrections.length === 0 ? (
            <Vide>Aucune erreur signalée sur les fiches.</Vide>
          ) : (
            <ul className="flex flex-col gap-3">
              {corrections.map((c) => (
                <Ligne
                  key={c.id}
                  titre={`${c.fiche} · ${MOTIFS_CORRECTION[c.motif]}`}
                  date={c.creeLe}
                  texte={[c.message ?? "Pas de précision.", c.contactPrive ? `Contact : ${c.contactPrive}` : null].filter(Boolean).join("\n")}
                  etiquettes={[c.traitee ? "Traitée" : "À vérifier"]}
                >
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/action/${c.actionId}`} target="_blank" className={BOUTON_PETIT}>
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      Voir la fiche
                    </Link>
                    <button type="button" onClick={() => agir("traiter", "correction", c.id)} className={BOUTON_PETIT}>
                      {c.traitee ? <RefreshCw className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                      {c.traitee ? "Rouvrir" : "Corrigée"}
                    </button>
                    <button type="button" onClick={() => agir("supprimer", "correction", c.id)} className={`${BOUTON_PETIT} text-coeur`}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Supprimer
                    </button>
                  </div>
                </Ligne>
              ))}
            </ul>
          ))}

        {onglet === "besoins" && abonnes.length > 0 && (
          <div className="mb-6 rounded-2xl bg-creme p-4 text-sm text-encre-douce">
            <p className="font-bold text-encre">Maraudes inscrites aux alertes par e-mail · {abonnes.length}</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {abonnes.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-encre">{a.nom}</span>
                  <span>{a.email}</span>
                  <span className="text-encre-pale">{a.jours.join(", ")}</span>
                  <button type="button" onClick={() => agir("supprimer", "abonne", a.id)} className="ml-auto text-xs font-semibold text-coeur hover:underline">
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {onglet === "besoins" &&
          (tableau.besoins.length === 0 ? (
            <Vide>Aucun besoin signalé.</Vide>
          ) : (
            <ul className="flex flex-col gap-3">
              {tableau.besoins.map((b) => (
                <Ligne
                  key={b.id}
                  titre={`${b.types.map((t) => TYPES_BESOIN[t].libelle).join(" · ")} · ${POUR_QUI[b.pourQui].libelle}`}
                  date={b.creeLe}
                  texte={`${b.lieu}\n${b.description}`}
                  etiquettes={[STATUTS_BESOIN[b.statut].libelle, ...(b.masque ? ["Masqué"] : []), ...(b.contactPrive ? [`Contact : ${b.contactPrive}`] : [])]}
                >
                  <BoutonsVisibilite masque={b.masque} onAction={(a) => agir(a, "besoin", b.id)} />
                </Ligne>
              ))}
            </ul>
          ))}

        {onglet === "messages" && (
          <div className="flex flex-col gap-8">
            {(Object.keys(tableau.messages) as CanalId[]).map((canal) => (
              <section key={canal}>
                <h2 className="font-display text-xl font-semibold"># {CANAUX[canal].nom}</h2>
                {tableau.messages[canal].length === 0 ? (
                  <Vide>Aucun message.</Vide>
                ) : (
                  <ul className="mt-3 flex flex-col gap-3">
                    {tableau.messages[canal].map((m) => (
                      <Ligne
                        key={m.id}
                        titre={`${m.auteur}${m.organisation ? ` · ${m.organisation}` : ""}`}
                        date={m.creeLe}
                        texte={m.texte}
                        etiquettes={[...(m.masque ? ["Masqué"] : []), ...((m.signalements ?? 0) > 0 ? [`${m.signalements} signalement(s)`] : [])]}
                      >
                        <BoutonsVisibilite masque={m.masque} onAction={(a) => agir(a, "message", m.id, canal)} />
                      </Ligne>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}

        {onglet === "intentions" &&
          (tableau.intentions.length === 0 ? (
            <Vide>Aucune intention déposée.</Vide>
          ) : (
            <ul className="flex flex-col gap-3">
              {tableau.intentions.map((i) => (
                <Ligne
                  key={i.id}
                  titre={`${i.visibilite === "confidentielle" ? "Confidentielle" : "Publique"}${i.prenom ? ` · ${i.prenom}` : ""}`}
                  date={i.creeLe}
                  texte={i.texte}
                  etiquettes={[`${i.prieres} prière(s)`, ...(i.masque ? ["Masquée"] : [])]}
                >
                  <BoutonsVisibilite masque={i.masque} onAction={(a) => agir(a, "intention", i.id)} />
                </Ligne>
              ))}
            </ul>
          ))}

        {onglet === "commerces" &&
          (tableau.commerces.length === 0 ? (
            <Vide>Aucune fiche proposée.</Vide>
          ) : (
            <ul className="flex flex-col gap-3">
              {tableau.commerces.map((c) => (
                <Ligne
                  key={c.id}
                  titre={`${c.nom} · ${TYPES_COMMERCE[c.type]}`}
                  date={c.creeLe}
                  texte={`${c.adresse}\n${c.description}\nOffres : ${c.offres.map((o) => OFFRES_COMMERCE[o].libelle).join(", ")}${c.horaires ? `\nHoraires : ${c.horaires}` : ""}${c.contact ? `\nContact public : ${c.contact}` : ""}${c.site_web ? `\nSite : ${c.site_web}` : ""}`}
                  etiquettes={[
                    c.statut === "approuve" ? "Publiée" : c.statut === "refuse" ? "Refusée" : "En attente",
                    ...(c.contactPrive ? [`Contact privé : ${c.contactPrive}`] : []),
                  ]}
                >
                  <div className="flex flex-wrap gap-2">
                    {c.statut !== "approuve" && (
                      <button type="button" onClick={() => agir("approuver", "commerce", c.id)} className={BOUTON_PETIT}>
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        Publier
                      </button>
                    )}
                    {c.statut !== "refuse" && (
                      <button type="button" onClick={() => agir("refuser", "commerce", c.id)} className={BOUTON_PETIT}>
                        <X className="h-3.5 w-3.5" aria-hidden />
                        Refuser
                      </button>
                    )}
                    <button type="button" onClick={() => agir("supprimer", "commerce", c.id)} className={`${BOUTON_PETIT} text-coeur`}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Supprimer
                    </button>
                  </div>
                </Ligne>
              ))}
            </ul>
          ))}

        {onglet === "noel" && (
          <div>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([`﻿${csv(tableau.noel)}`], { type: "text/csv;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "inscriptions-noel.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              disabled={tableau.noel.length === 0}
              className={BOUTON_PETIT}
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              Exporter en CSV
            </button>
            {tableau.noel.length === 0 ? (
              <Vide>Aucune inscription pour l’instant.</Vide>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {tableau.noel.map((i) => (
                  <Ligne
                    key={i.id}
                    titre={`${i.prenom}${i.nom ? ` ${i.nom}` : ""}`}
                    date={i.creeLe}
                    texte={[i.email, i.telephone, i.message].filter(Boolean).join("\n")}
                    etiquettes={i.roles.map((r) => ROLES_NOEL[r].libelle)}
                  >
                    <button type="button" onClick={() => agir("supprimer", "noel", i.id)} className={`${BOUTON_PETIT} text-coeur`}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Supprimer
                    </button>
                  </Ligne>
                ))}
              </ul>
            )}
          </div>
        )}

        {onglet === "engagements" && (
          <div>
            <p className="text-sm text-encre-douce">
              Les réponses au questionnaire « S’engager ». Elles ne sont visibles que par l’équipe : recontactez ces
              personnes, ou transmettez-les à l’association concernée avec leur accord.
            </p>
            <button
              type="button"
              onClick={() => telecharger("engagements-benevoles.csv", csvEngagements(engagements))}
              disabled={engagements.length === 0}
              className={`${BOUTON_PETIT} mt-3`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              Exporter en CSV
            </button>
            {engagements.length === 0 ? (
              <Vide>Aucune réponse pour l’instant.</Vide>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {engagements.map((e) => (
                  <Ligne
                    key={e.id}
                    titre={`${e.prenom}${e.actionNom ? ` · ${e.actionNom}` : ""}`}
                    date={e.creeLe}
                    texte={[
                      [e.email, e.telephone].filter(Boolean).join(" · ") || "Pas de coordonnées laissées",
                      `Disponible : ${e.disponibilites.map((x) => DISPONIBILITES[x]).join(", ")} · ${RYTHMES[e.rythme]}`,
                      e.dejaBenevole ? "Déjà bénévole" : "Premier engagement",
                      e.message,
                    ]
                      .filter(Boolean)
                      .join("\n")}
                    etiquettes={e.envies.map((x) => ENVIES[x])}
                  >
                    <button type="button" onClick={() => agir("supprimer", "engagement", e.id)} className={`${BOUTON_PETIT} text-coeur`}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Supprimer
                    </button>
                  </Ligne>
                ))}
              </ul>
            )}
          </div>
        )}

        {onglet === "publier" && <Publier onPublier={(canal, texte) => agir("publier", undefined, undefined, canal, texte)} />}
      </div>
    </div>
  );
}

function Vide({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 rounded-2xl border border-dashed border-sable-fonce p-6 text-center text-encre-douce">{children}</p>;
}

function Ligne({
  titre,
  date,
  texte,
  etiquettes,
  children,
}: {
  titre: string;
  date: string;
  texte: string;
  etiquettes: string[];
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-2xl border border-sable bg-papier p-4 shadow-douce">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-encre">{titre}</p>
        <p className="text-xs text-encre-pale">{dateLongue(date)}</p>
      </div>
      <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-encre-douce">{texte}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {etiquettes.map((e) => (
            <span key={e} className="rounded-full bg-creme-fonce px-2.5 py-0.5 text-xs font-semibold text-encre-douce">
              {e}
            </span>
          ))}
        </div>
        {children}
      </div>
    </li>
  );
}

function BoutonsVisibilite({ masque, onAction }: { masque?: boolean; onAction: (action: "masquer" | "afficher" | "supprimer") => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {masque ? (
        <button type="button" onClick={() => onAction("afficher")} className={BOUTON_PETIT}>
          <Eye className="h-3.5 w-3.5" aria-hidden />
          Rétablir
        </button>
      ) : (
        <button type="button" onClick={() => onAction("masquer")} className={BOUTON_PETIT}>
          <EyeOff className="h-3.5 w-3.5" aria-hidden />
          Masquer
        </button>
      )}
      <button type="button" onClick={() => onAction("supprimer")} className={`${BOUTON_PETIT} text-coeur`}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        Supprimer
      </button>
    </div>
  );
}

function Publier({ onPublier }: { onPublier: (canal: CanalId, texte: string) => Promise<boolean> }) {
  const [canal, setCanal] = useState<CanalId>("acteurs");
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [publie, setPublie] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setEnvoi(true);
        const ok = await onPublier(canal, texte);
        setEnvoi(false);
        if (ok) {
          setTexte("");
          setPublie(true);
        }
      }}
      className="flex max-w-2xl flex-col gap-4 rounded-3xl border border-sable bg-papier p-6 shadow-douce"
    >
      <p className="text-sm text-encre-douce">Publier une annonce au nom de l’« Équipe Cœur de Paris » (mise en avant dans le canal).</p>
      <select value={canal} onChange={(e) => setCanal(e.target.value as CanalId)} className={CHAMP}>
        {(Object.keys(CANAUX) as CanalId[]).map((c) => (
          <option key={c} value={c}>
            # {CANAUX[c].nom}
          </option>
        ))}
      </select>
      <textarea
        value={texte}
        onChange={(e) => {
          setTexte(e.target.value);
          setPublie(false);
        }}
        rows={5}
        maxLength={2000}
        required
        className={CHAMP}
        placeholder="Votre annonce…"
      />
      {publie && <p className="text-sm font-semibold text-sauge">Annonce publiée.</p>}
      <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} self-start`}>
        <Send className="h-4 w-4" aria-hidden />
        {envoi ? "Publication…" : "Publier"}
      </button>
    </form>
  );
}
