"use client";

import { useId } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AIDE, CHAMP, ETIQUETTE } from "@/lib/styles";

interface ChampProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  etiquette: string;
  aide?: React.ReactNode;
  valeur: string;
  onValeur: (v: string) => void;
  facultatif?: boolean;
}

export function Champ({ etiquette, aide, valeur, onValeur, facultatif, className, ...reste }: ChampProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={ETIQUETTE}>
        {etiquette}
        {facultatif && <span className="font-normal text-encre-pale"> (facultatif)</span>}
      </label>
      <input id={id} value={valeur} onChange={(e) => onValeur(e.target.value)} className={CHAMP} aria-describedby={aide ? `${id}-aide` : undefined} {...reste} />
      {aide && (
        <p id={`${id}-aide`} className={AIDE}>
          {aide}
        </p>
      )}
    </div>
  );
}

interface ZoneProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> {
  etiquette: string;
  aide?: React.ReactNode;
  valeur: string;
  onValeur: (v: string) => void;
  facultatif?: boolean;
  max?: number;
}

export function ZoneTexte({ etiquette, aide, valeur, onValeur, facultatif, max, className, rows = 4, ...reste }: ZoneProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={ETIQUETTE}>
        {etiquette}
        {facultatif && <span className="font-normal text-encre-pale"> (facultatif)</span>}
      </label>
      <textarea
        id={id}
        value={valeur}
        onChange={(e) => onValeur(e.target.value)}
        rows={rows}
        maxLength={max}
        className={`${CHAMP} resize-y leading-relaxed`}
        aria-describedby={aide ? `${id}-aide` : undefined}
        {...reste}
      />
      <div className="flex justify-between gap-3">
        {aide ? (
          <p id={`${id}-aide`} className={AIDE}>
            {aide}
          </p>
        ) : (
          <span />
        )}
        {max && valeur.length > max * 0.7 && (
          <span className="mt-1 flex-shrink-0 text-xs text-encre-pale">
            {valeur.length}/{max}
          </span>
        )}
      </div>
    </div>
  );
}

/** Champ piège invisible : les robots le remplissent, les humains ne le voient pas. */
export function PotDeMiel({ valeur, onValeur }: { valeur: string; onValeur: (v: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden opacity-0">
      <label>
        Ne pas remplir
        <input type="text" name="site" tabIndex={-1} autoComplete="off" value={valeur} onChange={(e) => onValeur(e.target.value)} />
      </label>
    </div>
  );
}

export function MessageErreur({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl border border-coeur/30 bg-coeur-pale px-4 py-3 text-sm font-semibold text-coeur-fonce">
      <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function MessageSucces({ titre, children }: { titre: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="animate-apparition flex items-start gap-3 rounded-3xl border border-sauge/30 bg-sauge-pale p-5 text-sauge">
      <CheckCircle2 className="mt-0.5 h-6 w-6 flex-shrink-0" aria-hidden />
      <div>
        <p className="font-display text-xl font-semibold text-encre">{titre}</p>
        {children && <div className="mt-1 text-[15px] leading-relaxed text-encre-douce">{children}</div>}
      </div>
    </div>
  );
}
