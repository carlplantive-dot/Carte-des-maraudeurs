import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronDown, ChevronRight, Mail, Phone } from "lucide-react";
import EcranSignaler from "@/components/coordination/EcranSignaler";
import { lienTelephoneSiao, SIAO } from "@/data/samuSocial";

export const metadata: Metadata = {
  title: "Signaler une situation inquiétante",
  description: "Une situation qui inquiète, sans danger immédiat : appeler le SIAO, ligne réservée aux maraudes, ou faire un bilan écrit au Samu social.",
};

const PETIT = "px-1 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#6B7280]";
const REPLI = "group rounded-[18px] bg-white px-4 py-3 ring-1 ring-[#E4E6EB] [&_summary::-webkit-details-marker]:hidden";

const AU_TELEPHONE = [
  "Le lieu précis, et depuis quand elle y est",
  "Sa description, pour la retrouver",
  "Ce qui vous inquiète, ce qu’elle demande",
  "Si elle est d’accord, si elle est déjà suivie",
  "Votre nom et votre maraude",
];

const AVANT: React.ReactNode[] = [
  "Demandez-lui son accord, autant que possible, et ce dont elle a besoin.",
  "Demandez si elle est déjà suivie par une maraude ou un service.",
  <>
    Une douche, un repas, un travailleur social ? Une orientation suffit souvent :{" "}
    <Link href="/aide" className="font-bold text-[#2F6FC0] underline-offset-2 hover:underline">
      Orienter vers une aide
    </Link>
    .
  </>,
  "Un refus d’aide n’est pas de l’hostilité : respectez son choix et son rythme.",
  "Plus le signalement est précis et étayé, plus la réponse est adaptée.",
];

/**
 * Signaler une situation inquiétante (choix de Carlito, 8 décembre 2026) :
 * le rappel 112 / 115, puis deux choix, appeler le SIAO ou faire un bilan
 * écrit. D'après la présentation du Samusocial de Paris aux maraudes
 * bénévoles (« Soirée Maraudes Jeunes », janvier 2025).
 */
export default function PageSignaler() {
  const tel = lienTelephoneSiao();
  const carteAppel = (
    <>
      <span className="flex items-center gap-3">
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-or text-nuit">
          <Phone className="h-6 w-6" strokeWidth={2.4} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[19px] font-extrabold leading-tight">Appeler le SIAO</span>
          <span className="block text-[13.5px] text-white/70">Ligne réservée aux maraudes · 24 h/24</span>
        </span>
      </span>
      <span className="mt-2 font-display text-[24px] font-extrabold tracking-wide text-or">{SIAO.telephone}</span>
      <span className="text-[14px] leading-snug text-white/80">
        {SIAO.provisoire ? "Numéro provisoire : le vrai numéro arrive bientôt." : "Pour une situation à traiter ce soir."}
      </span>
    </>
  );

  return (
    <EcranSignaler titre="Signaler une situation inquiétante" sousTitre="Sans danger immédiat pour sa vie" retour="/" libelleRetour="Retour à l’accueil">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-[calc(32px+env(safe-area-inset-bottom))] pt-4 lg:px-6 lg:pb-12">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-[#FFF4F2] px-3 py-2 text-[14px] font-semibold text-[#8E1B22]">
          Danger pour sa vie ?
          <a href="tel:112" className="rounded-lg bg-coeur px-2.5 py-1 font-display font-extrabold text-white">
            112
          </a>
          <span className="text-[#C9A6A3]" aria-hidden>
            ·
          </span>
          Abri ce soir ?
          <a href="tel:115" className="rounded-lg bg-nuit px-2.5 py-1 font-display font-extrabold text-white">
            115
          </a>
        </p>

        {/* « Avant de signaler » en entier, avant de choisir comment (demande de Carlito, 8 décembre 2026). */}
        <section aria-labelledby="titre-avant" className="rounded-[18px] bg-[#F6F1E7] px-4 py-3">
          <h2 id="titre-avant" className="text-[15px] font-bold text-nuit">
            Avant de signaler
          </h2>
          <ul className="mt-1.5 flex flex-col gap-1.5 text-[14px] leading-snug text-[#3A4150]">
            {AVANT.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-or-fonce" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        <h2 className={`${PETIT} pt-1`}>Comment signaler ?</h2>
        {tel ? (
          <a href={tel} className="flex flex-col gap-1 rounded-[20px] bg-nuit p-4 text-white transition-colors hover:bg-nuit-claire">
            {carteAppel}
          </a>
        ) : (
          <div className="flex flex-col gap-1 rounded-[20px] bg-nuit p-4 text-white">{carteAppel}</div>
        )}
        <Link
          href="/coordination/samu-social/bilan"
          className="flex flex-col gap-1 rounded-[20px] bg-white p-4 text-nuit ring-1 ring-[#DADDE3] transition-colors hover:bg-[#F6F7F9]"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#F1EEFA] text-[#5B3FB0]">
              <Mail className="h-6 w-6" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[19px] font-extrabold leading-tight">Faire un bilan écrit</span>
              <span className="block text-[13.5px] text-[#6B7280]">Un modèle à compléter, envoyé de votre messagerie</span>
            </span>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-[#9AA0AC]" aria-hidden />
          </span>
          <span className="mt-2 break-all text-[15px] font-bold text-[#2F6FC0] underline underline-offset-2">{SIAO.email}</span>
          <span className="text-[14px] leading-snug text-[#4B5263]">Pour un signalement complet, suivi en semaine.</span>
        </Link>

        <details open className={REPLI}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-bold text-nuit">
            Au téléphone, on vous demandera
            <ChevronDown className="h-5 w-5 flex-shrink-0 text-[#9AA0AC] transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14.5px] leading-snug text-nuit">
            {AU_TELEPHONE.map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2E7A4E]" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </details>
        <p className="mt-3 px-1 text-[12.5px] leading-snug text-encre-pale">
          D’après la présentation du Samusocial de Paris aux maraudes bénévoles (janvier 2025) : contenu d’un signalement, rôle du 115 et de la veille
          sociale.
        </p>
      </div>
    </EcranSignaler>
  );
}
