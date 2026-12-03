"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Champ, MessageErreur, MessageSucces, PotDeMiel, ZoneTexte } from "@/components/formulaires/Champs";
import { OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { requete } from "@/lib/client/requete";
import { BOUTON_COEUR, CHAMP, ETIQUETTE, puce } from "@/lib/styles";
import { OffreCommerce, TypeCommerce } from "@/types/communaute";

export default function FormulaireCommerce() {
  const [nom, setNom] = useState("");
  const [type, setType] = useState<TypeCommerce>("boulangerie");
  const [adresse, setAdresse] = useState("");
  const [offres, setOffres] = useState<OffreCommerce[]>([]);
  const [description, setDescription] = useState("");
  const [horaires, setHoraires] = useState("");
  const [contact, setContact] = useState("");
  const [siteWeb, setSiteWeb] = useState("");
  const [contactPrive, setContactPrive] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);

  if (envoye) {
    return (
      <MessageSucces titre="Merci, et bienvenue dans le carnet !">
        Votre fiche sera publiée dès que l’équipe de Cœur de Paris l’aura vérifiée. Nous vous contacterons si besoin.
      </MessageSucces>
    );
  }

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (offres.length === 0) {
      setErreur("Choisissez au moins une façon d’aider.");
      return;
    }
    setEnvoi(true);
    const r = await requete("/api/commerces", {
      corps: { nom, type, adresse, offres, description, horaires, contact, site_web: siteWeb, contactPrive, site },
    });
    setEnvoi(false);
    if (r.ok) setEnvoye(true);
    else setErreur(r.erreur ?? "L’envoi a échoué.");
  };

  return (
    <form onSubmit={envoyer} className="relative grid grid-cols-1 gap-5 sm:grid-cols-2">
      <PotDeMiel valeur={site} onValeur={setSite} />
      <Champ etiquette="Nom du commerce" valeur={nom} onValeur={setNom} required minLength={2} maxLength={80} />
      <div>
        <label htmlFor="type-commerce" className={ETIQUETTE}>
          Type de commerce
        </label>
        <select id="type-commerce" value={type} onChange={(e) => setType(e.target.value as TypeCommerce)} className={CHAMP}>
          {(Object.keys(TYPES_COMMERCE) as TypeCommerce[]).map((t) => (
            <option key={t} value={t}>
              {TYPES_COMMERCE[t]}
            </option>
          ))}
        </select>
      </div>
      <Champ
        etiquette="Adresse"
        valeur={adresse}
        onValeur={setAdresse}
        required
        minLength={5}
        maxLength={140}
        placeholder="12 rue Rambuteau, 75001 Paris"
        className="sm:col-span-2"
      />
      <fieldset className="sm:col-span-2">
        <legend className={ETIQUETTE}>Ce que vous proposez</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(OFFRES_COMMERCE) as OffreCommerce[]).map((o) => {
            const actif = offres.includes(o);
            return (
              <button
                key={o}
                type="button"
                aria-pressed={actif}
                onClick={() => setOffres((l) => (l.includes(o) ? l.filter((x) => x !== o) : [...l, o]))}
                className={puce(actif)}
                title={OFFRES_COMMERCE[o].detail}
              >
                {OFFRES_COMMERCE[o].detail}
              </button>
            );
          })}
        </div>
      </fieldset>
      <ZoneTexte
        etiquette="En quelques mots"
        valeur={description}
        onValeur={setDescription}
        required
        minLength={10}
        max={400}
        rows={3}
        placeholder="Ex. : nos invendus sont remis chaque soir à une maraude ; un café peut être suspendu à la caisse."
        className="sm:col-span-2"
      />
      <Champ etiquette="Horaires du don ou de l’accueil" facultatif valeur={horaires} onValeur={setHoraires} maxLength={100} placeholder="Ex. : invendus vers 20h" />
      <Champ etiquette="Contact affiché" facultatif valeur={contact} onValeur={setContact} maxLength={100} placeholder="Téléphone ou e-mail du commerce" />
      <Champ etiquette="Site web" facultatif type="url" valeur={siteWeb} onValeur={setSiteWeb} maxLength={160} placeholder="https://" />
      <Champ
        etiquette="Votre e-mail ou téléphone"
        valeur={contactPrive}
        onValeur={setContactPrive}
        required
        minLength={5}
        maxLength={120}
        aide="Pour valider la fiche avec vous. Jamais publié."
      />
      <div className="flex flex-col gap-3 sm:col-span-2">
        <MessageErreur>{erreur}</MessageErreur>
        <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} self-start`}>
          <Send className="h-4 w-4" aria-hidden />
          {envoi ? "Envoi…" : "Proposer mon commerce"}
        </button>
      </div>
    </form>
  );
}
