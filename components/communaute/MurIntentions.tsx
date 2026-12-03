"use client";

import { useCallback, useState } from "react";
import { Check, Flame, Lock, Users } from "lucide-react";
import { Bougie } from "@/components/Icone";
import BoutonSignalerAbus from "@/components/communaute/BoutonSignalerAbus";
import { Champ, MessageErreur, PotDeMiel, ZoneTexte } from "@/components/formulaires/Champs";
import { useIntervalleVisible, useMaintenant, useStockageLocal } from "@/lib/client/hooks";
import { requete } from "@/lib/client/requete";
import { ilYA, pluriel } from "@/lib/format";
import { BOUTON_OR, ETIQUETTE } from "@/lib/styles";
import { Intention, VisibiliteIntention } from "@/types/communaute";

interface Donnees {
  version: number;
  total: number;
  totalPrieres: number;
  intentions: Intention[];
}

const AUCUNE: string[] = [];

export default function MurIntentions({ initial }: { initial: Donnees }) {
  const [donnees, setDonnees] = useState(initial);
  const [masquees, setMasquees] = useState<string[]>([]);
  const [deposee, setDeposee] = useState<{ id?: string; visibilite: VisibiliteIntention } | null>(null);
  const [priees, setPriees] = useStockageLocal<string[]>("cdp-prieres", AUCUNE);
  const maintenant = useMaintenant();

  const rafraichir = useCallback(async () => {
    const r = await requete<Donnees & { inchange?: boolean }>(`/api/intentions?v=${donnees.version}`);
    if (r.ok && r.donnees && !r.donnees.inchange && r.donnees.intentions) setDonnees(r.donnees);
  }, [donnees.version]);
  useIntervalleVisible(rafraichir, 30_000);

  const prier = async (id: string) => {
    if (priees.includes(id)) return;
    setPriees([...priees, id]);
    setDonnees((d) => ({
      ...d,
      totalPrieres: d.totalPrieres + 1,
      intentions: d.intentions.map((i) => (i.id === id ? { ...i, prieres: i.prieres + 1 } : i)),
    }));
    const r = await requete<{ prieres: number }>(`/api/intentions/${id}`, { corps: {} });
    const compte = r.donnees?.prieres;
    if (r.ok && typeof compte === "number") {
      setDonnees((d) => ({ ...d, intentions: d.intentions.map((i) => (i.id === id ? { ...i, prieres: compte } : i)) }));
    }
  };

  const visibles = donnees.intentions.filter((i) => !masquees.includes(i.id));

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
      <section aria-labelledby="titre-depot" className="rounded-[2rem] border border-sable bg-papier p-6 shadow-douce sm:p-8 lg:sticky lg:top-24">
        <h2 id="titre-depot" className="font-display text-2xl font-semibold">
          Confier une intention
        </h2>
        {deposee ? (
          <div className="animate-apparition mt-6 flex flex-col items-center text-center">
            <Bougie className="h-36 w-auto" />
            <p className="mt-4 font-display text-xl font-semibold">Votre intention est déposée.</p>
            <p className="mt-2 leading-relaxed text-encre-douce">
              {deposee.visibilite === "publique"
                ? "Une bougie brûle pour elle sur le mur : d’autres vont prier avec vous."
                : "Elle reste confidentielle : seule l’équipe de Cœur de Paris la reçoit, pour la porter dans la prière."}
            </p>
            <button type="button" onClick={() => setDeposee(null)} className="mt-5 text-sm font-bold text-coeur hover:underline">
              Confier une autre intention
            </button>
          </div>
        ) : (
          <FormulaireIntention
            onDepot={(intention, visibilite) => {
              setDeposee({ id: intention?.id, visibilite });
              if (intention && visibilite === "publique") {
                setDonnees((d) => ({
                  ...d,
                  total: d.total + 1,
                  intentions: [{ ...intention, prieres: 0 }, ...d.intentions.filter((i) => i.id !== intention.id)],
                }));
              } else {
                setDonnees((d) => ({ ...d, total: d.total + 1 }));
              }
            }}
          />
        )}
      </section>

      <section aria-labelledby="titre-mur" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="titre-mur" className="font-display text-2xl font-semibold">
            Le mur des intentions
          </h2>
          <p className="flex items-center gap-3 text-sm text-encre-douce">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-or" aria-hidden />
              {pluriel(donnees.total, "intention confiée", "intentions confiées")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-or-fonce" aria-hidden />
              {pluriel(donnees.totalPrieres, "prière", "prières")}
            </span>
          </p>
        </div>

        {visibles.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-[2rem] border border-dashed border-sable-fonce bg-papier/60 px-6 py-12 text-center">
            <Bougie className="h-24 w-auto" allumee={false} />
            <p className="mt-4 font-display text-xl">Le mur attend sa première bougie.</p>
            <p className="mt-1 text-encre-douce">Soyez le premier à confier une intention.</p>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {visibles.map((i) => {
              const dejaPriee = priees.includes(i.id);
              const nouvelle = deposee?.id === i.id;
              return (
                <li
                  key={i.id}
                  className={`flex gap-4 rounded-3xl border bg-papier p-5 shadow-douce ${nouvelle ? "animate-apparition border-or" : "border-sable"}`}
                >
                  <Bougie className="h-20 w-auto flex-shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="whitespace-pre-line break-words font-display text-[1.05rem] italic leading-relaxed text-encre">{i.texte}</p>
                    <p className="mt-2 text-sm text-encre-pale">
                      {i.prenom ? `${i.prenom} · ` : ""}
                      {maintenant ? ilYA(i.creeLe, maintenant) : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <button
                        type="button"
                        onClick={() => prier(i.id)}
                        disabled={dejaPriee}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${
                          dejaPriee ? "bg-or-pale text-or-fonce" : "bg-encre text-white hover:bg-[#2f2725]"
                        }`}
                      >
                        {dejaPriee ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Flame className="h-3.5 w-3.5 text-or" aria-hidden />}
                        {dejaPriee ? "Vous priez avec" : "Je prie pour cette intention"}
                        <span className={dejaPriee ? "text-or-fonce/70" : "text-white/60"}>· {i.prieres}</span>
                      </button>
                      <BoutonSignalerAbus type="intention" id={i.id} onSignale={() => setMasquees((l) => [...l, i.id])} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function FormulaireIntention({ onDepot }: { onDepot: (i: Intention | undefined, v: VisibiliteIntention) => void }) {
  const [texte, setTexte] = useState("");
  const [prenom, setPrenom] = useState("");
  const [visibilite, setVisibilite] = useState<VisibiliteIntention>("publique");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    const r = await requete<{ intention?: Intention }>("/api/intentions", { corps: { texte, prenom, visibilite, site } });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "Le dépôt a échoué.");
      return;
    }
    onDepot(r.donnees?.intention, visibilite);
  };

  return (
    <form onSubmit={envoyer} className="relative mt-5 flex flex-col gap-5">
      <PotDeMiel valeur={site} onValeur={setSite} />
      <ZoneTexte
        etiquette="Votre intention"
        valeur={texte}
        onValeur={setTexte}
        required
        minLength={3}
        max={600}
        rows={5}
        placeholder="Pour ceux qui dormiront dehors cette nuit…"
        aide="Un prénom suffit : évitez les noms de famille et les détails qui permettraient de reconnaître quelqu’un."
      />
      <Champ etiquette="Votre prénom" facultatif valeur={prenom} onValeur={setPrenom} maxLength={40} autoComplete="given-name" />
      <fieldset>
        <legend className={ETIQUETTE}>Qui peut la lire ?</legend>
        <div className="flex flex-col gap-2">
          {(
            [
              ["publique", "Sur le mur des intentions", "D’autres pourront prier pour elle.", Flame],
              ["confidentielle", "Confidentielle", "Seule l’équipe de Cœur de Paris la reçoit, pour la porter dans la prière.", Lock],
            ] as const
          ).map(([id, titre, aide, IconeChoix]) => (
            <label
              key={id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
                visibilite === id ? "border-or bg-or-pale" : "border-sable-fonce hover:border-or"
              }`}
            >
              <input type="radio" name="visibilite" value={id} checked={visibilite === id} onChange={() => setVisibilite(id)} className="mt-1 accent-[#94650C]" />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-encre">
                  <IconeChoix className="h-3.5 w-3.5 text-or-fonce" aria-hidden />
                  {titre}
                </span>
                <span className="block text-xs leading-snug text-encre-douce">{aide}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <MessageErreur>{erreur}</MessageErreur>
      <button type="submit" disabled={envoi} className={BOUTON_OR}>
        <Flame className="h-4 w-4" aria-hidden />
        {envoi ? "Dépôt…" : "Déposer et allumer une bougie"}
      </button>
    </form>
  );
}
