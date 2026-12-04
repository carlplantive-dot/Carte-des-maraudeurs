import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarHeart,
  Camera,
  Church,
  Coffee,
  Eye,
  Flame,
  Footprints,
  Gift,
  Hand,
  HandCoins,
  HandHeart,
  Megaphone,
  MessagesSquare,
  Phone,
  Store,
  Users,
} from "lucide-react";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import EnTete from "@/components/ui/EnTete";
import { evenementsAVenir } from "@/data/evenements";
import { NOEL } from "@/data/noel";
import { getActionsCoeur } from "@/lib/initiatives";
import { BOUTON_COEUR } from "@/lib/styles";
import { instantParis, plageHoraire, resumeJours } from "@/lib/time";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Je veux aider",
  description:
    "Participer à des maraudes ou à un événement, devenir donateur, inscrire son commerce ou son association : toutes les façons d’aider au cœur de Paris.",
};

const PORTES = [
  { href: "#maraudes", icone: Footprints, titre: "Participer à des maraudes", texte: "Aller à la rencontre des personnes de la rue avec une équipe." },
  { href: "#evenement", icone: CalendarHeart, titre: "Participer à un événement", texte: "Le Noël des sans-abris et les rendez-vous du quartier." },
  { href: "#donner", icone: HandCoins, titre: "Devenir donateur", texte: "Ce qui manque, et où le déposer." },
  { href: "#organisme", icone: Building2, titre: "M’inscrire en tant qu’organisme", texte: "Commerce, association, paroisse." },
];

/** Petite carte-lien, commune aux sections de la page. */
function CarteLien({
  href,
  icone: IconeCarte,
  titre,
  texte,
}: {
  href: string;
  icone: typeof Store;
  titre: string;
  texte: string;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-3xl border border-sable bg-papier p-6 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70"
    >
      <IconeCarte className="h-8 w-8 text-coeur" aria-hidden />
      <span className="mt-4 font-display text-xl font-semibold">{titre}</span>
      <span className="mt-1.5 flex-1 leading-relaxed text-encre-douce">{texte}</span>
      <ArrowRight className="mt-4 h-5 w-5 text-coeur transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}

const AUTRES = [
  {
    href: "/signaler",
    icone: Megaphone,
    titre: "Signaler un besoin",
    texte: "Vous croisez quelqu’un qui a froid ou faim ? Signalez-le : une maraude prend le relais.",
  },
  {
    href: "/echanges",
    icone: MessagesSquare,
    titre: "Rejoindre les acteurs",
    texte: "Maraudes, paroisses, commerçants, donateurs : chacun son canal pour s’organiser.",
  },
  {
    href: "/prieres",
    icone: Flame,
    titre: "Prier",
    texte: "Déposez une intention ou priez pour celles des autres : la prière aussi tient chaud.",
  },
];

const REFLEXES = [
  { icone: Hand, titre: "Saluer", texte: "Un bonjour, un regard, un prénom : c’est souvent ce qui manque le plus." },
  { icone: Coffee, titre: "Demander", texte: "Proposez plutôt que d’imposer : « Je vais chercher un café, je vous en prends un ? »" },
  { icone: Eye, titre: "Observer", texte: "Ne réveillez pas brusquement. Si la personne ne réagit pas ou a très froid, appelez." },
  { icone: Phone, titre: "Appeler", texte: "Le 115 pour une mise à l’abri, le 15 pour une urgence médicale." },
  { icone: Camera, titre: "Respecter", texte: "Pas de photo, pas de publication : la rue n’enlève rien à la dignité." },
];

const TITRE_SECTION = "font-display text-3xl font-semibold";

export default async function PageAider() {
  const { actions } = await getActionsCoeur();
  const recrutent = actions.filter((a) => a.benevole_url).slice(0, 8);
  const [prochain] = evenementsAVenir(instantParis());

  return (
    <>
      <EnTete
        icone={HandHeart}
        surtitre="Je veux aider"
        titre="Merci. Le quartier a besoin de vous."
        actions={<BoutonEngager libelle="Je veux m’engager" />}
      >
        <p>
          Une heure par mois ou chaque semaine, seul ou en famille, avec vos mains, vos dons ou votre commerce : il y a
          mille façons de veiller sur ceux qui vivent dehors au cœur de Paris.
        </p>
      </EnTete>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6">
        <nav aria-label="Comment aider ?">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {PORTES.map((p) => (
              <li key={p.href}>
                <a
                  href={p.href}
                  className="flex h-full flex-col gap-2 rounded-3xl border border-sable bg-papier p-4 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70 sm:p-5"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coeur-pale text-coeur">
                    <p.icone className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="font-display text-lg font-semibold leading-tight">{p.titre}</span>
                  <span className="text-sm leading-snug text-encre-douce">{p.texte}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section id="maraudes" aria-labelledby="titre-maraudes" className="scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="titre-maraudes" className="font-display text-3xl font-semibold">
                Participer à des maraudes
              </h2>
              <p className="mt-2 max-w-2xl text-encre-douce">Ces équipes accueillent de nouveaux bénévoles, souvent sans engagement de durée.</p>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/echanges?canal=coordination" className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
                Le canal des maraudes
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/contacts" className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
                Tous les organismes
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/espace-maraudes" className="inline-flex items-center gap-1.5 font-semibold text-encre-douce hover:text-coeur">
                Déjà en maraude ? Votre espace
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
          {recrutent.length > 0 ? (
            <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
              {recrutent.map((a) => (
                <li key={a.id} className="flex items-center gap-4 rounded-2xl border border-sable bg-papier p-4 shadow-douce">
                  <div className="min-w-0 flex-1">
                    <Link href={`/action/${a.id}`} className="font-semibold text-encre hover:text-coeur">
                      {a.nom}
                    </Link>
                    <p className="text-sm text-encre-douce">
                      {a.association} · {resumeJours(a.jours)}, {plageHoraire(a)}
                    </p>
                  </div>
                  <BoutonEngager
                    action={{ id: a.id, nom: a.nom, association: a.association, benevole_url: a.benevole_url }}
                    icone={false}
                    className="flex-shrink-0 rounded-full bg-coeur px-4 py-2 text-sm font-bold text-white hover:bg-coeur-fonce"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-encre-douce">
              Contactez directement les associations depuis{" "}
              <Link href="/contacts" className="font-semibold text-coeur hover:underline">
                la liste des organismes
              </Link>
              .
            </p>
          )}
        </section>

        <section id="evenement" aria-labelledby="titre-evenement" className="scroll-mt-20">
          <h2 id="titre-evenement" className={TITRE_SECTION}>
            Participer à un événement
          </h2>
          <p className="mt-2 max-w-2xl text-encre-douce">
            Servir à table, tenir le vestiaire, chanter, accueillir : les grands rendez-vous du quartier ont besoin de bras.
          </p>
          {prochain && (
            <Link
              href={prochain.href}
              className="group mt-6 flex flex-col gap-1 rounded-3xl bg-nuit p-6 text-white shadow-douce transition hover:bg-nuit-claire sm:flex-row sm:items-center sm:gap-6"
            >
              <CalendarHeart className="h-9 w-9 flex-shrink-0 text-or" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-2xl font-semibold">{prochain.titre}</span>
                <span className="block text-white/75 first-letter:uppercase">
                  {prochain.dateEnLettres}
                  {prochain.horaires && `, ${prochain.horaires}`}
                </span>
              </span>
              <span className="mt-3 inline-flex items-center gap-1.5 font-bold text-or sm:mt-0">
                Je participe
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          )}
          <Link href="/evenements" className="mt-4 inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
            Tous les événements
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>

        <section id="donner" aria-labelledby="titre-donner" className="scroll-mt-20">
          <h2 id="titre-donner" className={TITRE_SECTION}>
            Devenir donateur
          </h2>
          <p className="mt-2 max-w-2xl text-encre-douce">
            Ce qui aide le plus en ce moment :{" "}
            {NOEL.dons
              .slice(0, 4)
              .map((d) => d.toLowerCase())
              .join(", ")}
            . Pas d’argent liquide dans la rue : passez par les associations et les commerces partenaires.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <li>
              <CarteLien
                href="/echanges?canal=donateurs"
                icone={MessagesSquare}
                titre="Le canal des donateurs"
                texte="Les associations y disent ce qui leur manque ; proposez ce que vous pouvez donner."
              />
            </li>
            <li>
              <CarteLien
                href="/commerces"
                icone={Store}
                titre="Déposer près de chez vous"
                texte="Les commerces partenaires collectent les dons et les remettent aux maraudes."
              />
            </li>
            <li>
              <CarteLien
                href="/noel#dons"
                icone={Gift}
                titre="Les dons pour le Noël"
                texte="Bonnets, chaussettes, duvets, douceurs : la liste de ce qui fera plaisir le 24 décembre."
              />
            </li>
          </ul>
        </section>

        <section id="organisme" aria-labelledby="titre-organisme" className="scroll-mt-20">
          <h2 id="titre-organisme" className={TITRE_SECTION}>
            M’inscrire en tant qu’organisme
          </h2>
          <p className="mt-2 max-w-2xl text-encre-douce">
            Rejoignez le réseau du cœur de Paris : vous apparaissez sur la carte, et les autres acteurs savent comment vous
            joindre. Chaque inscription est relue par l’équipe.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <li>
              <CarteLien
                href="/commerces#inscription"
                icone={Store}
                titre="Un commerce"
                texte="Invendus, café suspendu, un verre d’eau, une prise pour recharger : remplissez la fiche en deux minutes."
              />
            </li>
            <li>
              <CarteLien
                href="/echanges?canal=acteurs"
                icone={Users}
                titre="Une association ou une maraude"
                texte="Présentez votre action dans le canal « Tout le quartier » : l’équipe l’ajoute à la carte."
              />
            </li>
            <li>
              <CarteLien
                href="/echanges?canal=paroisses"
                icone={Church}
                titre="Une paroisse"
                texte="Annoncez vos accueils et vos repas dans le canal des paroisses, et retrouvez-les sur la carte."
              />
            </li>
          </ul>
        </section>

        <section aria-labelledby="titre-autres">
          <h2 id="titre-autres" className={TITRE_SECTION}>
            Et aussi
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AUTRES.map((f) => (
              <li key={f.href}>
                <CarteLien href={f.href} icone={f.icone} titre={f.titre} texte={f.texte} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titre-reflexes" className="rounded-[2rem] bg-encre p-6 text-white sm:p-10">
          <h2 id="titre-reflexes" className="font-display text-3xl font-semibold">
            Les bons réflexes face à une personne à la rue
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {REFLEXES.map((r, i) => (
              <li key={r.titre}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-or">
                  <r.icone className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 font-semibold">
                  {i + 1}. {r.titre}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">{r.texte}</p>
              </li>
            ))}
          </ol>
          <Link href="/signaler" className={`${BOUTON_COEUR} mt-10`}>
            <Megaphone className="h-4 w-4" aria-hidden />
            Signaler un besoin
          </Link>
        </section>
      </div>
    </>
  );
}
