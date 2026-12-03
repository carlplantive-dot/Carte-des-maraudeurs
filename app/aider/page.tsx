import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Coffee, Eye, Flame, HandHeart, Hand, Megaphone, MessagesSquare, Phone, Star, Store, Camera } from "lucide-react";
import BoutonEngager from "@/components/engagement/BoutonEngager";
import EnTete from "@/components/ui/EnTete";
import { getActionsCoeur } from "@/lib/initiatives";
import { BOUTON_COEUR } from "@/lib/styles";
import { plageHoraire, resumeJours } from "@/lib/time";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Je veux aider",
  description:
    "Rejoindre une maraude, signaler un besoin, donner, préparer le Noël des sans-abris, prier : toutes les façons d’aider au cœur de Paris.",
};

const FACONS = [
  {
    href: "/signaler",
    icone: Megaphone,
    titre: "Signaler un besoin",
    texte: "Vous croisez quelqu’un qui a froid ou faim ? Signalez-le : une maraude prend le relais.",
  },
  {
    href: "/noel",
    icone: Star,
    titre: "Le Noël des sans-abris",
    texte: "Servir à table, tenir le vestiaire, chanter, offrir des cadeaux : rejoignez la grande fête de l’hiver.",
  },
  {
    href: "/commerces",
    icone: Store,
    titre: "Donner près de chez vous",
    texte: "Les commerces partenaires collectent vos dons et accueillent les personnes de la rue.",
  },
  {
    href: "/echanges",
    icone: MessagesSquare,
    titre: "Rejoindre les acteurs",
    texte: "Présentez-vous dans le canal des acteurs : associations et maraudes cherchent souvent du renfort.",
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

export default async function PageAider() {
  const { actions } = await getActionsCoeur();
  const recrutent = actions.filter((a) => a.benevole_url).slice(0, 8);

  return (
    <>
      <EnTete
        icone={HandHeart}
        surtitre="Je veux aider"
        titre="Merci. Le quartier a besoin de vous."
        actions={<BoutonEngager libelle="Je veux m’engager" />}
      >
        <p>
          Une heure par mois ou chaque semaine, seul ou en famille, avec vos mains, vos dons ou votre prière : il y a
          mille façons de veiller sur ceux qui vivent dehors au cœur de Paris.
        </p>
      </EnTete>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6">
        <section aria-labelledby="titre-maraudes">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="titre-maraudes" className="font-display text-3xl font-semibold">
                Rejoindre une maraude ou un accueil
              </h2>
              <p className="mt-2 max-w-2xl text-encre-douce">Ces équipes accueillent de nouveaux bénévoles, souvent sans engagement de durée.</p>
            </div>
            <Link href="/contacts" className="inline-flex items-center gap-1.5 font-semibold text-coeur hover:underline">
              Tous les organismes
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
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

        <section aria-labelledby="titre-facons">
          <h2 id="titre-facons" className="font-display text-3xl font-semibold">
            Toutes les façons d’aider
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FACONS.map((f) => (
              <li key={f.href}>
                <Link href={f.href} className="group flex h-full flex-col rounded-3xl border border-sable bg-papier p-6 shadow-douce transition hover:-translate-y-0.5 hover:border-or/70">
                  <f.icone className="h-8 w-8 text-coeur" aria-hidden />
                  <span className="mt-4 font-display text-xl font-semibold">{f.titre}</span>
                  <span className="mt-1.5 flex-1 leading-relaxed text-encre-douce">{f.texte}</span>
                  <ArrowRight className="mt-4 h-5 w-5 text-coeur transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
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
