"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, PenLine, Send, ShieldCheck, TriangleAlert, UserX } from "lucide-react";
import Feuille from "@/components/ui/Feuille";
import { alertesConfidentialite, CHOSES, GENRES_FIL, type Phrase, PHRASES, textePhrase } from "@/data/coordination";
import { LIEUX_CLES } from "@/data/lieux";
import type { SorteInfo, TypeMessage } from "@/types/communaute";

/**
 * « Prévenir les équipes » : une phrase toute faite, un lieu public du
 * quartier, ce qui manque ou ce qui reste, une courte précision relue pour
 * qu'aucun prénom ni adresse ne parte dans le Fil. Et la charte du Fil, à
 * accepter avant le premier message.
 */

export interface EnvoiFil {
  type: TypeMessage;
  sorte?: SorteInfo;
  lieu?: string;
  texte: string;
  /** Le message libre de la zone d'écriture (elle se vide une fois envoyé). */
  libre?: boolean;
}

const PETIT = "text-[12.5px] font-bold uppercase tracking-[0.09em] text-[#6B7280]";
const CHIP = "inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14.5px] font-bold transition-colors";
const CHAMP =
  "block h-12 w-full rounded-2xl border border-sable-fonce bg-white px-4 text-[16px] text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";
const FAMILLES = ["presence", "besoin", "passage", "suivi", "distribuer"] as const;
const PRECISION_MAX = 120;
const AUTRE = "autre";

/** « Forum des Halles · Canopée » → « Forum des Halles » */
const nomLieu = (nom: string) => nom.split(" · ")[0];

/** Ce qui pourrait faire reconnaître quelqu'un, en rouge, sous le champ. */
export function AlertesConfidentialite({ alertes, className = "" }: { alertes: string[]; className?: string }) {
  if (!alertes.length) return null;
  return (
    <p role="status" className={`flex items-start gap-1.5 text-[13.5px] font-semibold leading-snug text-[#B4232B] ${className}`}>
      <UserX className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
      <span>
        {alertes.join(" ")} Décrivez la situation, pas la personne.
      </span>
    </p>
  );
}

export function FeuillePhrases({
  signature,
  onFermer,
  onEnvoyer,
  onMessageLibre,
}: {
  /** La maraude au nom de laquelle part le message (sinon, la charte d'abord). */
  signature: string | null;
  onFermer: () => void;
  onEnvoyer: (corps: EnvoiFil) => Promise<string | null>;
  onMessageLibre: () => void;
}) {
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const [lieu, setLieu] = useState<string | null>(null);
  const [autreLieu, setAutreLieu] = useState("");
  const [choses, setChoses] = useState<string[]>([]);
  const [precision, setPrecision] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  // Une précision qui ressemble à un prénom ou à une adresse : relue avant d'envoyer quand même.
  const [alerteVue, setAlerteVue] = useState(false);

  const choisir = (p: Phrase) => {
    setPhrase(p);
    setChoses([]);
    setErreur(null);
  };

  if (!phrase) {
    return (
      <Feuille titre="Prévenir les équipes" sousTitre="Choisissez une phrase : elle part au nom de votre maraude, sans votre prénom." onFermer={onFermer}>
        <div className="flex flex-col gap-3 pb-1">
          {FAMILLES.map((f) => {
            const d = GENRES_FIL[f];
            return (
              <section key={f}>
                <h3 className="flex items-center gap-1.5 px-1 text-[12.5px] font-bold uppercase tracking-[0.08em]" style={{ color: d.couleur }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: d.couleur }} aria-hidden /> {d.libelle}
                </h3>
                <ul className="mt-1.5 overflow-hidden rounded-2xl bg-white ring-1 ring-[#E4E6EB]">
                  {PHRASES.filter((p) => p.famille === f).map((p) => (
                    <li key={p.id} className="border-b border-[#EEF0F3] last:border-b-0">
                      <button type="button" onClick={() => choisir(p)} className="flex min-h-[50px] w-full items-center gap-2 px-3.5 py-2.5 text-left hover:bg-[#F6F7F9]">
                        <span className="flex-1 text-[15.5px] font-semibold leading-snug text-nuit">{p.texte}</span>
                        <ChevronRight className="h-4 w-4 flex-shrink-0 text-[#B0B5C0]" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <button
            type="button"
            onClick={onMessageLibre}
            className="flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-white px-3.5 text-left ring-1 ring-[#E4E6EB] hover:bg-[#F6F7F9]"
          >
            <PenLine className="h-5 w-5 flex-shrink-0 text-nuit" aria-hidden />
            <span className="flex-1 text-[15.5px] font-bold text-nuit">Écrire un message libre</span>
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-[#B0B5C0]" aria-hidden />
          </button>
          <p className="flex items-start gap-2 rounded-xl bg-[#FFF4F2] px-3 py-2.5 text-[13.5px] leading-snug text-[#8E1B22]">
            <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
            <span>
              Danger pour la vie : <strong>appelez le 112</strong>. Mise à l’abri : <strong>le 115</strong>. Le Fil ne remplace jamais un appel.
            </span>
          </p>
        </div>
      </Feuille>
    );
  }

  const d = GENRES_FIL[phrase.famille];
  const lieuRequis = phrase.id !== "pris";
  const lieuChoisi = lieu === AUTRE ? autreLieu.trim() : lieu ? nomLieu(LIEUX_CLES.find((l) => l.id === lieu)!.nom) : "";
  const texte = textePhrase(phrase, choses);
  const alertes = alertesConfidentialite(`${lieu === AUTRE ? `${autreLieu}. ` : ""}${precision}`);

  const envoyer = async () => {
    setErreur(null);
    if (lieuRequis && lieuChoisi.length < 3) return setErreur("Touchez le lieu : un lieu public du quartier.");
    if (phrase.choses && !choses.length) return setErreur(phrase.id === "donner" ? "Touchez ce qu’il vous reste." : "Touchez ce qu’il faut.");
    if (alertes.length && !alerteVue) {
      setAlerteVue(true);
      return setErreur("Relisez la précision : rien qui permette de reconnaître quelqu’un.");
    }
    setEnvoi(true);
    const e = await onEnvoyer({
      type: phrase.type,
      sorte: phrase.sorte,
      lieu: lieuChoisi || undefined,
      texte: [texte, precision.trim()].filter(Boolean).join("\n"),
    });
    setEnvoi(false);
    if (e) setErreur(e);
  };

  return (
    <Feuille
      titre={phrase.texte}
      sousTitre={
        <button type="button" onClick={() => setPhrase(null)} className="inline-flex items-center gap-1 font-bold text-[#2F6FC0] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Choisir une autre phrase
        </button>
      }
      onFermer={onFermer}
      pied={
        <>
          {erreur && (
            <p role="alert" className="text-[14.5px] font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
          <button
            type="button"
            onClick={envoyer}
            disabled={envoi}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-nuit font-display text-[17px] font-extrabold text-white transition-colors hover:bg-nuit-claire disabled:opacity-60"
          >
            <Send className="h-5 w-5" aria-hidden />
            {alertes.length && alerteVue ? "Envoyer quand même" : signature ? `Envoyer au nom de ${signature}` : "Envoyer"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4 pb-1">
        <fieldset>
          <legend className={PETIT}>Où ? Un lieu public du quartier{lieuRequis ? "" : " (facultatif)"}</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...LIEUX_CLES.map((l) => ({ id: l.id, court: l.court })), { id: AUTRE, court: "Autre lieu" }].map((l) => {
              const actif = lieu === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => setLieu(actif ? null : l.id)}
                  className={`${CHIP} ${actif ? "bg-nuit text-white" : "bg-white text-nuit ring-1 ring-[#DADDE3]"}`}
                >
                  {actif && <Check className="h-4 w-4 text-or" aria-hidden />}
                  {l.court}
                </button>
              );
            })}
          </div>
          {lieu === AUTRE && (
            <input
              value={autreLieu}
              onChange={(e) => {
                setAutreLieu(e.target.value);
                setAlerteVue(false);
              }}
              placeholder="Ex. parvis Saint-Merri"
              maxLength={60}
              className={`${CHAMP} mt-2`}
              aria-label="Autre lieu public"
              autoFocus
            />
          )}
          <p className="mt-1.5 text-[12.5px] text-[#6B7280]">Jamais d’adresse, ni de position précise d’une personne.</p>
        </fieldset>

        {phrase.choses && (
          <fieldset>
            <legend className={PETIT}>{phrase.id === "donner" ? "Ce qu’il vous reste" : "Besoin de quoi ?"}</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CHOSES.map((c) => {
                const actif = choses.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setChoses((l) => (actif ? l.filter((x) => x !== c) : [...l, c]))}
                    className={`${CHIP} ${actif ? "text-white" : "bg-white text-nuit ring-1 ring-[#DADDE3]"}`}
                    style={actif ? { background: d.couleur } : undefined}
                  >
                    {actif && <Check className="h-4 w-4" aria-hidden />}
                    {c}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <label className="flex flex-col">
          <span className={PETIT}>Précision (facultatif)</span>
          <input
            value={precision}
            onChange={(e) => {
              setPrecision(e.target.value);
              setAlerteVue(false);
              setErreur(null);
            }}
            placeholder={phrase.choses ? "Ex. taille L, pour 3 personnes" : "Ex. vers 22 h, côté jardin"}
            maxLength={PRECISION_MAX}
            className={`${CHAMP} mt-2 ${alertes.length ? "!border-[#C4291C] !ring-4 !ring-[#C4291C]/20" : ""}`}
          />
          <AlertesConfidentialite alertes={alertes} className="mt-1.5" />
          <span className="mt-1 self-end text-[12px] text-[#8A90A0]">
            {precision.length} / {PRECISION_MAX}
          </span>
        </label>

        <div className="rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[#E4E6EB]">
          <p className={PETIT}>Aperçu</p>
          <p className="mt-1 text-[15px] font-semibold leading-snug text-nuit">
            {lieuChoisi && <span className="font-bold text-[#6B7280]">{lieuChoisi} · </span>}
            {texte}
          </p>
          {precision.trim() && <p className="mt-0.5 text-[14px] leading-snug text-[#4B5263]">{precision.trim()}</p>}
          <p className="mt-1 text-[13px] text-[#6B7280]">
            {signature ? `Signé : ${signature}` : "Signé par votre maraude"} · disparaît du Fil {phrase.sorte === "revoir" ? "dans 7 jours" : "dans 48 h"}
          </p>
        </div>
      </div>
    </Feuille>
  );
}

export const REGLES_CHARTE: [string, string][] = [
  ["Jamais de nom", ", de prénom, de surnom, de photo, d’âge ni de description qui permette de reconnaître quelqu’un."],
  ["Des lieux publics", " seulement (Forum, Châtelet…), jamais une adresse ni une position précise."],
  ["Des situations, pas des personnes", " : « besoin de duvets ici », pas « l’homme au chien »."],
  ["Ni santé, ni papiers", " : rien sur l’état de santé, la nationalité ou la situation administrative."],
  ["Une urgence", " se dit au 112 ou au 115 d’abord. Le Fil ne remplace jamais un appel."],
];

/** La charte du Fil, et la maraude au nom de laquelle on écrit. */
export function FeuilleCharte({
  maraudeInitiale,
  dejaAcceptee,
  envoiEnAttente,
  onFermer,
  onAccepter,
}: {
  maraudeInitiale: string;
  dejaAcceptee: boolean;
  /** Un message attend : il part dès que la charte est acceptée. */
  envoiEnAttente: boolean;
  onFermer: () => void;
  onAccepter: (maraude: string) => void;
}) {
  const [maraude, setMaraude] = useState(maraudeInitiale);
  const [coche, setCoche] = useState(dejaAcceptee);
  const [erreur, setErreur] = useState<string | null>(null);

  const valider = () => {
    if (maraude.trim().length < 2) return setErreur("Indiquez votre maraude ou votre association.");
    if (!coche) return setErreur("Cochez l’engagement pour écrire dans le Fil.");
    onAccepter(maraude.trim());
  };

  return (
    <Feuille
      titre="La charte du Fil"
      sousTitre="Le Fil est lu par toutes les équipes du quartier. Pendant l’essai, il est ouvert sans code : n’y écrivez que ce que tout le monde peut lire."
      onFermer={onFermer}
      pied={
        <>
          {erreur && (
            <p role="alert" className="text-[14.5px] font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
          <button
            type="button"
            onClick={valider}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-or font-display text-[17px] font-extrabold text-nuit transition-colors hover:bg-or-fonce hover:text-white"
          >
            {envoiEnAttente ? "J’accepte et j’envoie" : dejaAcceptee ? "Enregistrer" : "J’accepte"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5 pb-1">
        <ul className="flex flex-col gap-2.5 rounded-2xl bg-white px-4 py-3.5 text-[14.5px] leading-snug text-nuit ring-1 ring-[#E4E6EB]">
          {REGLES_CHARTE.map(([g, r]) => (
            <li key={g} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2E7A4E]" aria-hidden />
              <span>
                <strong>{g}</strong>
                {r}
              </span>
            </li>
          ))}
        </ul>
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-bold text-encre">Votre maraude ou association</span>
          <input value={maraude} onChange={(e) => setMaraude(e.target.value)} placeholder="Ex. Sant’Egidio" maxLength={40} className={CHAMP} />
          <span className="flex items-start gap-1.5 text-[13px] leading-snug text-encre-douce">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2F6FC0]" aria-hidden />
            Vos messages sont signés de ce nom seulement, jamais de votre prénom.
          </span>
        </label>
        <button
          type="button"
          aria-pressed={coche}
          onClick={() => setCoche((c) => !c)}
          className="flex items-start gap-2.5 rounded-2xl px-1 py-1 text-left text-[15px] font-semibold leading-snug text-nuit"
        >
          <span
            className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border-[1.5px] ${coche ? "border-nuit bg-nuit" : "border-sable-fonce bg-white"}`}
            aria-hidden
          >
            {coche && <Check className="h-4 w-4 text-or" strokeWidth={3} />}
          </span>
          Je m’engage à respecter la charte au nom de ma maraude.
        </button>
      </div>
    </Feuille>
  );
}
