import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, HeartHandshake, Lock, ShieldCheck, Siren, Trash2 } from "lucide-react";
import EnTete from "@/components/ui/EnTete";

export const metadata: Metadata = {
  title: "Charte & confidentialité",
  description: "Les règles des espaces d’échange de Cœur de Paris et ce que nous faisons (et ne faisons pas) de vos données.",
};

const REGLES = [
  {
    icone: HeartHandshake,
    titre: "La dignité d’abord",
    texte:
      "On ne publie jamais le nom de famille, la photo, l’état de santé ou une description permettant de reconnaître une personne accompagnée. On parle des situations, pas des personnes.",
  },
  {
    icone: ShieldCheck,
    titre: "La bienveillance",
    texte:
      "Pas d’insulte, de propos discriminatoire, de prosélytisme insistant ni de publicité. Chacun, croyant ou non, doit pouvoir se sentir chez lui.",
  },
  {
    icone: Siren,
    titre: "Les urgences ailleurs",
    texte: "Ces espaces ne sont pas surveillés en permanence. Une personne en danger : appelez le 115, le 15 ou le 112.",
  },
  {
    icone: EyeOff,
    titre: "Une modération partagée",
    texte:
      "Chacun peut signaler un contenu déplacé : après plusieurs signalements, il est masqué en attendant que l’équipe le relise. L’équipe peut masquer ou supprimer tout contenu contraire à la charte.",
  },
];

export default function PageCharte() {
  return (
    <>
      <EnTete icone={ShieldCheck} surtitre="Charte & confidentialité" titre="Un lieu sûr, pour tous">
        <p>
          Cœur de Paris réunit des personnes très différentes autour d’un même souci : ceux qui vivent dehors. Voici les
          règles qui nous permettent de nous parler en confiance, et ce que nous faisons de vos informations.
        </p>
      </EnTete>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-14 px-4 py-12 sm:px-6">
        <section aria-labelledby="titre-regles">
          <h2 id="titre-regles" className="font-display text-3xl font-semibold">
            La charte des échanges
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {REGLES.map((r) => (
              <li key={r.titre} className="rounded-3xl border border-sable bg-papier p-6 shadow-douce">
                <r.icone className="h-7 w-7 text-coeur" aria-hidden />
                <h3 className="mt-3 font-display text-xl font-semibold">{r.titre}</h3>
                <p className="mt-2 leading-relaxed text-encre-douce">{r.texte}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titre-donnees" className="flex flex-col gap-6 leading-relaxed text-encre-douce">
          <h2 id="titre-donnees" className="font-display text-3xl font-semibold text-encre">
            Vos données
          </h2>
          <div>
            <h3 className="font-semibold text-encre">Ce qui est public</h3>
            <p className="mt-1">
              Les messages des canaux (prénom ou pseudo, rôle, structure, texte), les besoins signalés par une structure
              (type, repère, description) et les intentions de prière déposées sur le mur. Les besoins disparaissent du fil
              au bout de 7 jours.
            </p>
          </div>
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-encre">
              <Lock className="h-4 w-4 text-or-fonce" aria-hidden />
              Ce qui reste privé
            </h3>
            <p className="mt-1">
              Les signalements qui concernent une personne : leur repère, leur description, leur position (arrondie à
              une centaine de mètres) et le contact de qui a signalé ne sont visibles que par les maraudes du quartier,
              dans un espace protégé par un code, et par l’équipe. Restent aussi privés les coordonnées des inscrits au
              Noël des sans-abris, le contact des commerçants qui proposent leur fiche, celui laissé avec une erreur
              signalée sur une fiche, et les intentions confidentielles. Seule l’équipe de modération y a accès, pour vous
              recontacter ou vérifier une information.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-encre">Ce que nous ne gardons pas</h3>
            <p className="mt-1">
              Ni votre adresse IP (seule une empreinte chiffrée et temporaire sert à limiter les abus), ni cookie
              publicitaire, ni outil de pistage. Votre navigateur retient seulement, chez vous, le prénom utilisé dans les
              canaux et les intentions pour lesquelles vous avez prié.
            </p>
          </div>
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-encre">
              <Trash2 className="h-4 w-4 text-or-fonce" aria-hidden />
              Faire retirer un contenu
            </h3>
            <p className="mt-1">
              Utilisez le bouton « Signaler » sous le contenu, ou demandez-le dans le{" "}
              <Link href="/echanges" className="font-semibold text-coeur hover:underline">
                canal des acteurs
              </Link>{" "}
              : l’équipe le retirera.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
