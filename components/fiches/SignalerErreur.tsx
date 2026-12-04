"use client";

import { useState } from "react";
import { Check, Flag } from "lucide-react";
import { Champ, MessageErreur, MessageSucces, PotDeMiel, ZoneTexte } from "@/components/formulaires/Champs";
import { MOTIFS_CORRECTION } from "@/data/corrections";
import { requete } from "@/lib/client/requete";
import { BOUTON_COEUR, BOUTON_PETIT, ETIQUETTE, puce } from "@/lib/styles";
import { MotifCorrection } from "@/types/communaute";

/** « Signaler une erreur » : un petit formulaire déplié sous la fiche, qui part vers l'équipe. */
export default function SignalerErreur({ actionId, className = "" }: { actionId: number; className?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState<MotifCorrection | null>(null);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);

  if (succes) {
    return (
      <div className={className}>
        <MessageSucces titre="Merci, c’est transmis.">L’équipe vérifie l’information et corrige la fiche.</MessageSucces>
      </div>
    );
  }

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={`inline-flex h-11 items-center gap-2 rounded-full border border-sable-fonce bg-papier px-4 text-[15px] font-bold text-encre-douce transition-colors hover:border-or hover:text-encre ${className}`}
      >
        <Flag className="h-4 w-4" aria-hidden />
        Signaler une erreur
      </button>
    );
  }

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (!motif) {
      setErreur("Dites-nous ce qui ne va pas.");
      return;
    }
    setEnvoi(true);
    const r = await requete("/api/corrections", { corps: { actionId, motif, message, contact, site } });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’envoi a échoué.");
      return;
    }
    setSucces(true);
  };

  return (
    <form onSubmit={envoyer} className={`relative flex flex-col gap-4 rounded-2xl border border-sable bg-creme p-4 ${className}`}>
      <PotDeMiel valeur={site} onValeur={setSite} />
      <fieldset>
        <legend className={ETIQUETTE}>Qu’est-ce qui n’est plus juste ?</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MOTIFS_CORRECTION) as MotifCorrection[]).map((m) => (
            <button key={m} type="button" aria-pressed={motif === m} onClick={() => setMotif(m)} className={`${puce(motif === m)} px-3 py-1.5`}>
              {motif === m && <Check className="h-3.5 w-3.5" aria-hidden />}
              {MOTIFS_CORRECTION[m]}
            </button>
          ))}
        </div>
      </fieldset>
      <ZoneTexte
        etiquette="Ce qui est juste"
        facultatif
        valeur={message}
        onValeur={setMessage}
        max={600}
        rows={3}
        placeholder="Ex. : fermé le mardi depuis novembre, ouvert le jeudi de 9h à 12h."
      />
      <Champ
        etiquette="Pour vous recontacter"
        facultatif
        valeur={contact}
        onValeur={setContact}
        maxLength={120}
        aide="E-mail ou téléphone, visible seulement par l’équipe."
      />
      <MessageErreur>{erreur}</MessageErreur>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} px-4 py-2.5 text-sm`}>
          {envoi ? "Envoi…" : "Envoyer"}
        </button>
        <button type="button" onClick={() => setOuvert(false)} className={BOUTON_PETIT}>
          Annuler
        </button>
      </div>
    </form>
  );
}
