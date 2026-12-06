"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { ROLES, ROLES_PUBLICS } from "@/data/canaux";
import { useStockageLocal } from "@/lib/client/hooks";
import { RoleAuteur } from "@/types/communaute";

/**
 * L'identité de celui qui écrit dans les canaux : demandée une seule fois,
 * au premier message, puis gardée dans le navigateur.
 */
export interface Profil {
  auteur: string;
  role: RoleAuteur;
  organisation?: string;
}

const CLE_PROFIL = "cdp-profil";
const PROFIL_ABSENT: Profil | null = null;

export function useProfil(): [Profil | null, (p: Profil) => void] {
  const [profil, setProfil] = useStockageLocal<Profil | null>(CLE_PROFIL, PROFIL_ABSENT);
  return [profil, setProfil];
}

/** L'initiale dans une pastille aux couleurs du profil. */
export function Avatar({ nom, role, className = "h-8 w-8 text-sm" }: { nom: string; role: RoleAuteur; className?: string }) {
  const r = ROLES[role] ?? ROLES.riverain;
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center rounded-full font-bold ${className}`}
      style={{ background: r.fond, color: r.couleur }}
      aria-hidden
    >
      {nom.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

const CHAMP_PROFIL =
  "h-[42px] w-full rounded-xl border border-sable-fonce bg-papier px-3.5 text-[15.5px] font-normal text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";

/** Prénom, structure et « Vous êtes » (en pastilles). */
export function ChampsProfil({
  auteur,
  onAuteur,
  role,
  onRole,
  organisation,
  onOrganisation,
}: {
  auteur: string;
  onAuteur: (v: string) => void;
  role: RoleAuteur;
  onRole: (r: RoleAuteur) => void;
  organisation: string;
  onOrganisation: (v: string) => void;
}) {
  // La structure est facultative : repliée tant qu'on ne l'ouvre pas.
  const [voirStructure, setVoirStructure] = useState(false);
  return (
    <div className="grid grid-cols-2 gap-x-2.5 gap-y-2 lg:grid-cols-3">
      <label className="flex min-w-0 flex-col gap-1 text-[13.5px] font-bold text-encre">
        Votre prénom
        <input
          value={auteur}
          onChange={(e) => onAuteur(e.target.value)}
          placeholder="Prénom"
          maxLength={40}
          autoComplete="given-name"
          className={CHAMP_PROFIL}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-[13.5px] font-bold text-encre">
        Vous êtes
        <span className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ background: ROLES[role]?.couleur }} aria-hidden />
          <select
            value={role}
            onChange={(e) => onRole(e.target.value as RoleAuteur)}
            className={`${CHAMP_PROFIL} appearance-none truncate pl-7 pr-8 font-semibold`}
          >
            {ROLES_PUBLICS.map((r) => (
              <option key={r} value={r}>
                {ROLES[r].libelle}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-encre-douce" aria-hidden />
        </span>
      </label>
      {voirStructure || organisation.trim() !== "" ? (
        <label className="col-span-2 flex min-w-0 flex-col gap-1 text-[13.5px] font-bold text-encre lg:col-span-1">
          <span>
            Structure <span className="font-normal text-encre-douce">(facultatif)</span>
          </span>
          <input
            value={organisation}
            onChange={(e) => onOrganisation(e.target.value)}
            autoFocus={voirStructure && organisation === ""}
            placeholder="Association, paroisse…"
            maxLength={60}
            autoComplete="organization"
            className={CHAMP_PROFIL}
          />
        </label>
      ) : (
        <button
          type="button"
          onClick={() => setVoirStructure(true)}
          aria-expanded={false}
          className="col-span-2 flex items-center gap-1 justify-self-start text-[14px] font-bold text-or-fonce hover:underline lg:col-span-1 lg:self-end lg:pb-2.5"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Ma structure <span className="font-normal text-encre-douce">(facultatif)</span>
        </button>
      )}
    </div>
  );
}

/** « L · Léa · Bénévole » en haut de la liste des canaux : un appui pour modifier. */
export function PuceProfil() {
  const [profil, setProfil] = useProfil();
  const dialogue = useRef<HTMLDialogElement>(null);
  const idTitre = useId();
  const [auteur, setAuteur] = useState("");
  const [role, setRole] = useState<RoleAuteur>("benevole");
  const [organisation, setOrganisation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    const d = dialogue.current;
    return () => d?.close();
  }, []);

  if (!profil) return null;

  const ouvrir = () => {
    setAuteur(profil.auteur);
    setRole(profil.role);
    setOrganisation(profil.organisation ?? "");
    setErreur(null);
    dialogue.current?.showModal();
  };

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    if (auteur.trim().length < 2) {
      setErreur("Indiquez votre prénom ou un pseudo.");
      return;
    }
    setProfil({ auteur: auteur.trim(), role, organisation: organisation.trim() || undefined });
    dialogue.current?.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={ouvrir}
        className="inline-flex h-[38px] max-w-[60%] flex-shrink-0 items-center gap-2 rounded-full border border-sable bg-papier pl-[5px] pr-3 text-sm font-semibold text-encre transition-colors hover:border-or"
        aria-label={`Vous écrivez en tant que ${profil.auteur}, ${ROLES[profil.role]?.libelle.toLowerCase()}. Modifier`}
      >
        <Avatar nom={profil.auteur} role={profil.role} className="h-7 w-7 text-[13px]" />
        <span className="truncate">
          {profil.auteur} · {ROLES[profil.role]?.libelle}
        </span>
      </button>
      <dialog
        ref={dialogue}
        aria-labelledby={idTitre}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogue.current?.close();
        }}
        className="mx-0 mb-0 mt-auto w-full max-w-full rounded-t-[26px] bg-papier text-encre backdrop:bg-[rgb(21_32_59/0.48)] sm:m-auto sm:max-w-lg sm:rounded-[26px]"
      >
        <form onSubmit={enregistrer} className="flex flex-col gap-4 px-[18px] pb-[calc(22px+env(safe-area-inset-bottom))] pt-5 sm:p-6">
          <h2 id={idTitre} className="font-display text-xl font-extrabold tracking-[-0.01em]">
            Votre nom dans les canaux
          </h2>
          <ChampsProfil
            auteur={auteur}
            onAuteur={setAuteur}
            role={role}
            onRole={setRole}
            organisation={organisation}
            onOrganisation={setOrganisation}
          />
          {erreur && <p className="text-sm font-semibold text-coeur-fonce">{erreur}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogue.current?.close()}
              className="h-11 rounded-full border border-sable-fonce bg-papier px-5 text-[15px] font-bold text-encre-douce hover:border-or"
            >
              Annuler
            </button>
            <button type="submit" className="h-11 rounded-full bg-coeur px-5 text-[15px] font-bold text-white hover:bg-coeur-fonce">
              Enregistrer
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
