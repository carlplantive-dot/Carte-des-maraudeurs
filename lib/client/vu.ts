import { CanalId } from "@/types/communaute";

/** La clé du dernier message vu dans un canal (pastilles « non lus » de la liste des canaux). */
export function cleVu(canal: CanalId): string {
  return `cdp-vu-${canal}`;
}
