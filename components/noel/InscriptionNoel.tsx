"use client";

import { useState } from "react";
import { Check, Star } from "lucide-react";
import { Champ, MessageErreur, MessageSucces, PotDeMiel, ZoneTexte } from "@/components/formulaires/Champs";
import { ROLES_NOEL } from "@/data/noel";
import { requete } from "@/lib/client/requete";
import { pluriel } from "@/lib/format";
import { BOUTON_COEUR, ETIQUETTE } from "@/lib/styles";
import { RoleNoel } from "@/types/communaute";

interface Compteurs {
  inscrits: number;
  benevoles: number;
}

export default function InscriptionNoel({ compteurs: initiaux }: { compteurs: Compteurs }) {
  const [compteurs, setCompteurs] = useState(initiaux);
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [roles, setRoles] = useState<RoleNoel[]>(["benevole"]);
  const [message, setMessage] = useState("");
  const [site, setSite] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [inscrit, setInscrit] = useState(false);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (!email.trim() && !telephone.trim()) {
      setErreur("Laissez-nous un e-mail ou un téléphone pour vous recontacter.");
      return;
    }
    if (roles.length === 0) {
      setErreur("Choisissez au moins une façon de participer.");
      return;
    }
    setEnvoi(true);
    const r = await requete<{ inscrits?: number; benevoles?: number }>("/api/noel", {
      corps: { prenom, nom, email, telephone, roles, message, site },
    });
    setEnvoi(false);
    if (!r.ok) {
      setErreur(r.erreur ?? "L’inscription a échoué.");
      return;
    }
    if (typeof r.donnees?.inscrits === "number") {
      setCompteurs({ inscrits: r.donnees.inscrits, benevoles: r.donnees.benevoles ?? compteurs.benevoles });
    }
    setInscrit(true);
  };

  return (
    <div className="flex flex-col gap-6">
      {compteurs.inscrits > 0 && (
        <p className="inline-flex items-center gap-2 self-start rounded-full bg-or-pale px-4 py-2 text-sm font-semibold text-or-fonce">
          <Star className="h-4 w-4 fill-or text-or" aria-hidden />
          Déjà {pluriel(compteurs.inscrits, "inscrit", "inscrits")}, dont {pluriel(compteurs.benevoles, "bénévole", "bénévoles")}
        </p>
      )}
      {inscrit ? (
        <MessageSucces titre={prenom.trim() ? `Merci ${prenom.trim()} !` : "Merci !"}>
          Votre inscription est bien reçue. L’équipe vous recontactera dans les prochains jours pour vous donner le lieu
          exact et organiser votre venue.
        </MessageSucces>
      ) : (
        <form onSubmit={envoyer} className="relative grid grid-cols-1 gap-5 sm:grid-cols-2">
          <PotDeMiel valeur={site} onValeur={setSite} />
          <fieldset className="sm:col-span-2">
            <legend className={ETIQUETTE}>Je participe en tant que…</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(ROLES_NOEL) as RoleNoel[]).map((r) => {
                const actif = roles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setRoles((l) => (l.includes(r) ? l.filter((x) => x !== r) : [...l, r]))}
                    className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition-colors ${
                      actif ? "border-coeur bg-coeur-pale" : "border-sable-fonce bg-papier hover:border-or"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border ${
                        actif ? "border-coeur bg-coeur text-white" : "border-sable-fonce bg-papier"
                      }`}
                      aria-hidden
                    >
                      {actif && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-encre">{ROLES_NOEL[r].libelle}</span>
                      <span className="block text-xs leading-snug text-encre-douce">{ROLES_NOEL[r].detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Champ etiquette="Prénom" valeur={prenom} onValeur={setPrenom} required minLength={2} maxLength={40} autoComplete="given-name" />
          <Champ etiquette="Nom" facultatif valeur={nom} onValeur={setNom} maxLength={60} autoComplete="family-name" />
          <Champ etiquette="E-mail" type="email" valeur={email} onValeur={setEmail} maxLength={120} autoComplete="email" />
          <Champ etiquette="Téléphone" type="tel" valeur={telephone} onValeur={setTelephone} maxLength={30} autoComplete="tel" />
          <p className="-mt-3 text-xs text-encre-pale sm:col-span-2">
            Un e-mail ou un téléphone suffit. Vos coordonnées ne sont visibles que par l’équipe d’organisation.
          </p>
          <ZoneTexte
            etiquette="Un mot pour l’équipe"
            facultatif
            valeur={message}
            onValeur={setMessage}
            max={600}
            rows={3}
            placeholder="Vos disponibilités, ce que vous pouvez apporter, une idée…"
            className="sm:col-span-2"
          />
          <div className="flex flex-col gap-3 sm:col-span-2">
            <MessageErreur>{erreur}</MessageErreur>
            <button type="submit" disabled={envoi} className={`${BOUTON_COEUR} self-start`}>
              <Star className="h-4 w-4" aria-hidden />
              {envoi ? "Inscription…" : "Je m’inscris"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
