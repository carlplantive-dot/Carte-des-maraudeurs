import {
  BedDouble,
  BriefcaseBusiness,
  Church,
  DoorOpen,
  Footprints,
  HandHeart,
  HeartHandshake,
  Megaphone,
  Pill,
  Shirt,
  ShowerHead,
  Soup,
  Stethoscope,
  Store,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { useId } from "react";
import { NomIcone } from "@/lib/categories";

const ICONES: Record<NomIcone, LucideIcon> = {
  footprints: Footprints,
  soup: Soup,
  shirt: Shirt,
  "heart-handshake": HeartHandshake,
  "briefcase-business": BriefcaseBusiness,
  stethoscope: Stethoscope,
  "bed-double": BedDouble,
  church: Church,
  store: Store,
  megaphone: Megaphone,
  "hand-heart": HandHeart,
  "shower-head": ShowerHead,
  pill: Pill,
  wifi: Wifi,
  "door-open": DoorOpen,
};

export default function Icone({ nom, className, strokeWidth = 2 }: { nom: NomIcone; className?: string; strokeWidth?: number }) {
  const Composant = ICONES[nom];
  return <Composant className={className} strokeWidth={strokeWidth} aria-hidden />;
}

/** Une bougie allumée — pour les intentions de prière. */
export function Bougie({ className, allumee = true }: { className?: string; allumee?: boolean }) {
  // Identifiants uniques : plusieurs bougies cohabitent sur une même page.
  const id = useId();
  const halo = `halo-${id}`;
  const cire = `cire-${id}`;
  return (
    <svg viewBox="0 0 64 120" className={className} aria-hidden xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={halo} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEE74B" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#EEBA4A" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#EEBA4A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={cire} x1="0" x2="1">
          <stop offset="0%" stopColor="#FFF6E3" />
          <stop offset="55%" stopColor="#FBE9C2" />
          <stop offset="100%" stopColor="#F0D9A8" />
        </linearGradient>
      </defs>
      {allumee && <circle cx="32" cy="30" r="30" fill={`url(#${halo})`} />}
      {allumee && (
        <g className="flamme">
          <path d="M32 8c5 8 9 13 9 20a9 9 0 0 1-18 0c0-7 4-12 9-20z" fill="#EEBA4A" />
          <path d="M32 17c2.8 4.6 5 7.6 5 11.4a5 5 0 0 1-10 0c0-3.8 2.2-6.8 5-11.4z" fill="#FEE74B" />
        </g>
      )}
      <path d="M32 38v6" stroke="#39302E" strokeWidth="2" strokeLinecap="round" />
      <rect x="18" y="44" width="28" height="68" rx="5" fill={`url(#${cire})`} stroke="#E1CFB4" />
      <path d="M22 44c0 6 4 8 4 12" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" fill="none" />
    </svg>
  );
}
