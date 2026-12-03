"use client";

import Link from "next/link";
import { LogoComplet } from "@/components/brand/Logo";

export default function PageHorsLigne() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <LogoComplet className="h-44 w-auto" idArc="arc-hors-ligne" />
      <h1 className="mt-6 font-display text-3xl font-semibold">Vous êtes hors ligne</h1>
      <p className="mt-3 max-w-sm text-encre-douce">
        Les pages déjà consultées restent disponibles. En cas d’urgence, le téléphone fonctionne toujours :
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {[
          { n: "115", t: "Samu social" },
          { n: "15", t: "SAMU" },
          { n: "112", t: "Urgences" },
        ].map((u) => (
          <a key={u.n} href={`tel:${u.n}`} className="rounded-2xl bg-coeur px-4 py-2 font-bold text-white">
            {u.n} <span className="font-semibold opacity-80">{u.t}</span>
          </a>
        ))}
      </div>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-encre px-5 py-2.5 text-sm font-bold text-white"
        >
          Réessayer
        </button>
        <Link href="/aide" className="rounded-full border border-sable-fonce bg-papier px-5 py-2.5 text-sm font-bold">
          J’ai besoin d’aide
        </Link>
      </div>
    </div>
  );
}
