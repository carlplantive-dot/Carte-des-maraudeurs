"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { PencilLine, Send } from "lucide-react";
import { LogoMarque } from "@/components/brand/Logo";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import { MessageErreur, PotDeMiel } from "@/components/formulaires/Champs";
import { CANAUX, ROLES, ROLES_PUBLICS } from "@/data/canaux";
import { useIntervalleVisible, useMaintenant, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { dateLongue, ilYA, initiales } from "@/lib/format";
import { CHAMP } from "@/lib/styles";
import { CanalId, Message, RoleAuteur } from "@/types/communaute";

interface Profil {
  auteur: string;
  role: RoleAuteur;
  organisation?: string;
}

interface Props {
  canal: CanalId;
  initial: { version: number; messages: Message[] };
  /** Rôle proposé par défaut à un nouveau venu. */
  roleParDefaut?: RoleAuteur;
}

const PROFIL_ABSENT: Profil | null = null;
const URL_REGEX = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"»])/g;

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const cleJour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ

function libelleJour(iso: string, maintenant: number | null): string {
  const jour = cleJour.format(new Date(iso));
  if (maintenant) {
    if (jour === cleJour.format(new Date(maintenant))) return "Aujourd’hui";
    if (jour === cleJour.format(new Date(maintenant - 86_400_000))) return "Hier";
  }
  const texte = formatJour.format(new Date(iso));
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

function TexteAvecLiens({ texte }: { texte: string }) {
  const morceaux = texte.split(URL_REGEX);
  return (
    <>
      {morceaux.map((m, i) =>
        i % 2 === 1 ? (
          <a key={i} href={m} target="_blank" rel="noopener noreferrer nofollow ugc" className="break-all font-semibold text-coeur underline-offset-2 hover:underline">
            {m}
          </a>
        ) : (
          <Fragment key={i}>{m}</Fragment>
        )
      )}
    </>
  );
}

export default function Canal({ canal, initial, roleParDefaut = "benevole" }: Props) {
  const infos = CANAUX[canal];
  const [version, setVersion] = useState(initial.version);
  const [messages, setMessages] = useState(initial.messages);
  const [masques, setMasques] = useState<string[]>([]);
  const [profilStocke, setProfilStocke] = useStockageLocal<Profil | null>("cdp-profil", PROFIL_ABSENT);
  const [profilSession, setProfilSession] = useState<Profil | null>(null);
  const profil = profilSession ?? profilStocke;
  const [edition, setEdition] = useState(false);
  const [auteur, setAuteur] = useState("");
  const [role, setRole] = useState<RoleAuteur>(roleParDefaut);
  const [organisation, setOrganisation] = useState("");
  const [texte, setTexte] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const maintenant = useMaintenant();
  const fil = useRef<HTMLDivElement>(null);
  const collerEnBas = useRef(true);
  const formulaire = useRef<HTMLFormElement>(null);

  const rafraichir = useCallback(async () => {
    const r = await requete<{ version: number; inchange?: boolean; messages?: Message[] }>(`/api/canaux/${canal}?v=${version}`);
    if (!r.ok || !r.donnees || r.donnees.inchange || !r.donnees.messages) return;
    setVersion(r.donnees.version);
    setMessages(r.donnees.messages);
  }, [canal, version]);
  useIntervalleVisible(rafraichir, 8_000);

  useEffect(() => {
    const el = fil.current;
    if (el && collerEnBas.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const identiteAffichee = !profil || edition;
  const visibles = messages.filter((m) => !masques.includes(m.id));

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const p: Profil | null = identiteAffichee
      ? { auteur: auteur.trim(), role, organisation: organisation.trim() || undefined }
      : profil;
    if (!p || p.auteur.length < 2) {
      setErreur("Indiquez votre prénom ou un pseudo.");
      return;
    }
    if (texte.trim().length < 2) {
      setErreur("Votre message est vide.");
      return;
    }
    setEnvoi(true);
    const r = await requete<{ message?: Message }>(`/api/canaux/${canal}`, { corps: { ...p, texte, site } });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’envoi a échoué.");
      return;
    }
    setProfilSession(p);
    setProfilStocke(p);
    setEdition(false);
    setTexte("");
    collerEnBas.current = true;
    const nouveau = r.donnees?.message;
    if (nouveau) setMessages((l) => [...l.filter((m) => m.id !== nouveau.id), nouveau]);
  };

  const modifierIdentite = () => {
    if (profil) {
      setAuteur(profil.auteur);
      setRole(profil.role);
      setOrganisation(profil.organisation ?? "");
    }
    setEdition(true);
  };

  const jours = visibles.map((m) => libelleJour(m.creeLe, maintenant));

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-sable bg-papier shadow-douce">
      <div
        ref={fil}
        onScroll={(e) => {
          const el = e.currentTarget;
          collerEnBas.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="h-[58vh] min-h-[22rem] overflow-y-auto px-4 py-5 sm:px-6"
        aria-live="polite"
        aria-label={`Messages du canal ${infos.nom}`}
      >
        <div className="mb-6 flex gap-3 rounded-2xl border border-or/40 bg-or-pale p-4">
          <LogoMarque className="h-9 w-auto flex-shrink-0" />
          <p className="text-sm leading-relaxed text-encre">{infos.accueil}</p>
        </div>

        {visibles.length === 0 && (
          <p className="py-8 text-center text-encre-douce">Aucun message pour l’instant. Lancez la conversation !</p>
        )}

        <ol className="flex flex-col gap-5">
          {visibles.map((m, i) => {
            const jour = jours[i];
            const separateur = i === 0 || jours[i - 1] !== jour;
            const equipe = m.role === "equipe";
            return (
              <Fragment key={m.id}>
                {separateur && (
                  <li className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.12em] text-encre-pale" aria-hidden>
                    <span className="h-px flex-1 bg-sable" />
                    {jour}
                    <span className="h-px flex-1 bg-sable" />
                  </li>
                )}
                <li className={`flex gap-3 ${equipe ? "rounded-2xl bg-coeur-pale/60 p-3" : ""}`}>
                  {equipe ? (
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-papier p-1 ring-1 ring-coeur/30">
                      <LogoMarque className="h-6 w-auto" />
                    </span>
                  ) : (
                    <span
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ background: ROLES[m.role]?.couleur ?? "#6D5F58" }}
                      aria-hidden
                    >
                      {initiales(m.auteur)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-bold text-encre">{m.auteur}</span>
                      <span className="text-xs font-semibold" style={{ color: ROLES[m.role]?.couleur }}>
                        {ROLES[m.role]?.libelle}
                        {m.organisation && ` · ${m.organisation}`}
                      </span>
                      <time className="text-xs text-encre-pale" dateTime={m.creeLe} title={dateLongue(m.creeLe)}>
                        {maintenant ? ilYA(m.creeLe, maintenant) : ""}
                      </time>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-encre">
                      <TexteAvecLiens texte={m.texte} />
                    </p>
                    {!equipe && (
                      <div className="mt-1">
                        <BoutonSignalerAbus type="message" id={m.id} canal={canal} onSignale={() => setMasques((l) => [...l, m.id])} />
                      </div>
                    )}
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ol>
      </div>

      <form ref={formulaire} onSubmit={envoyer} className="relative border-t border-sable bg-creme px-4 py-4 sm:px-6">
        <PotDeMiel valeur={site} onValeur={setSite} />
        {identiteAffichee ? (
          <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="block">
              <span className="sr-only">Votre prénom ou pseudo</span>
              <input
                value={auteur}
                onChange={(e) => setAuteur(e.target.value)}
                placeholder="Votre prénom ou pseudo"
                maxLength={40}
                className={`${CHAMP} py-2 text-sm`}
                autoComplete="given-name"
              />
            </label>
            <label className="block">
              <span className="sr-only">Vous êtes</span>
              <select value={role} onChange={(e) => setRole(e.target.value as RoleAuteur)} className={`${CHAMP} py-2 text-sm`}>
                {ROLES_PUBLICS.map((r) => (
                  <option key={r} value={r}>
                    {ROLES[r].libelle}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="sr-only">Votre structure (facultatif)</span>
              <input
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
                placeholder="Structure (facultatif)"
                maxLength={60}
                className={`${CHAMP} py-2 text-sm`}
                autoComplete="organization"
              />
            </label>
          </div>
        ) : (
          <p className="mb-2 flex flex-wrap items-center gap-2 text-sm text-encre-douce">
            Vous écrivez en tant que <strong className="text-encre">{profil?.auteur}</strong>
            <span style={{ color: profil ? ROLES[profil.role]?.couleur : undefined }} className="font-semibold">
              {profil && ROLES[profil.role]?.libelle}
              {profil?.organisation && ` · ${profil.organisation}`}
            </span>
            <button type="button" onClick={modifierIdentite} className="inline-flex items-center gap-1 font-semibold text-coeur hover:underline">
              <PencilLine className="h-3.5 w-3.5" aria-hidden />
              modifier
            </button>
          </p>
        )}
        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="sr-only">Votre message</span>
            <textarea
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(min-width: 1024px)").matches) {
                  e.preventDefault();
                  formulaire.current?.requestSubmit();
                }
              }}
              rows={2}
              maxLength={1200}
              placeholder="Écrire un message…"
              className={`${CHAMP} resize-none`}
            />
          </label>
          <button
            type="submit"
            disabled={envoi}
            className="inline-flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-coeur text-white shadow-chaude transition-colors hover:bg-coeur-fonce disabled:opacity-60"
          >
            <Send className="h-5 w-5" aria-hidden />
            <span className="sr-only">Envoyer</span>
          </button>
        </div>
        <div className="mt-2">
          <MessageErreur>{erreur}</MessageErreur>
        </div>
        <p className="mt-1 text-xs text-encre-pale">
          Visible par tous. Jamais de nom, de photo ni d’information de santé d’une personne accompagnée.
        </p>
      </form>
    </div>
  );
}
