import Image from "next/image";
import { CalendarHeart, Church, Footprints, HandCoins, HandHeart, Store, Users, type LucideIcon } from "lucide-react";
import { CanalId } from "@/types/communaute";

/** L'icône et les couleurs de chaque canal, partout la même (liste, conversation, contacts). */
export const APPARENCE_CANAL: Record<CanalId, { icone: LucideIcon; couleur: string; fond: string; image?: string }> = {
  coordination: { icone: Footprints, couleur: "#C9242C", fond: "#FCEBEA" },
  associations: { icone: HandHeart, couleur: "#2F6E9E", fond: "#E5EEF6" },
  paroisses: { icone: Church, couleur: "#4E4592", fond: "#EFEDF7" },
  commercants: { icone: Store, couleur: "#94650C", fond: "#FFF6E3" },
  donateurs: { icone: HandCoins, couleur: "#8A5A2B", fond: "#F6ECE1" },
  acteurs: { icone: Users, couleur: "#3F7A52", fond: "#E6F2EA" },
  noel: { icone: CalendarHeart, couleur: "#15203B", fond: "#FFFFFF", image: "/brand/noel-des-sans-abris.webp" },
};

const TAILLES = {
  xs: { boite: "h-7 w-7 rounded-[9px]", icone: "h-4 w-4", px: 28 },
  sm: { boite: "h-10 w-10 rounded-[13px]", icone: "h-5 w-5", px: 40 },
  md: { boite: "h-[46px] w-[46px] rounded-[15px]", icone: "h-[22px] w-[22px]", px: 46 },
  lg: { boite: "h-[52px] w-[52px] rounded-2xl", icone: "h-6 w-6", px: 52 },
} as const;

export default function IconeCanal({ canal, taille = "lg", className = "" }: { canal: CanalId; taille?: keyof typeof TAILLES; className?: string }) {
  const a = APPARENCE_CANAL[canal];
  const t = TAILLES[taille];
  if (a.image) {
    return (
      <Image
        src={a.image}
        alt=""
        width={t.px * 2}
        height={t.px * 2}
        className={`${t.boite} flex-shrink-0 border border-sable bg-papier object-cover ${className}`}
      />
    );
  }
  const Icone = a.icone;
  return (
    <span className={`flex flex-shrink-0 items-center justify-center ${t.boite} ${className}`} style={{ background: a.fond, color: a.couleur }} aria-hidden>
      <Icone className={t.icone} />
    </span>
  );
}
