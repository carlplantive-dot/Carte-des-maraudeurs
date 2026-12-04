import { NextResponse } from "next/server";
import { memeSecret, signer } from "@/lib/api";
import { COLLECTIONS, store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Lien « Ne plus recevoir ces messages » des e-mails d'alerte. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const cle = url.searchParams.get("cle") ?? "";
  const valide = id.length > 0 && id.length < 60 && memeSecret(cle, signer(id));
  if (valide) await store.supprimer(COLLECTIONS.abonnesAlertes, id);
  return NextResponse.redirect(new URL(`/espace-maraudes?desabonnement=${valide ? "ok" : "erreur"}`, url.origin), 303);
}
