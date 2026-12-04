import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarHeart,
  Church,
  Footprints,
  HandCoins,
  Megaphone,
  MessagesSquare,
  ShieldCheck,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import Canal from "@/components/communaute/Canal";
import AnnuaireOrganismes from "@/components/contacts/AnnuaireOrganismes";
import ContactsCanal, { Contact } from "@/components/echanges/ContactsCanal";
import { genreAction } from "@/components/carte/lieux";
import AvisDemo from "@/components/ui/AvisDemo";
import EnTete from "@/components/ui/EnTete";
import { CANAUX, CANAUX_AUSSI, CANAUX_ECHANGES, CANAUX_FAMILLES, ROLE_PAR_CANAL } from "@/data/canaux";
import { commerces as exemples, OFFRES_COMMERCE, TYPES_COMMERCE } from "@/data/commerces";
import { NOEL } from "@/data/noel";
import { paroisses } from "@/data/paroisses";
import { listerCommercesApprouves, listerMessages } from "@/lib/communaute";
import { moyensDeContact } from "@/lib/contact";
import { getActionsCoeur } from "@/lib/initiatives";
import { organismesDepuisActions } from "@/lib/organismes";
import { store } from "@/lib/store";
import { CanalId, Commerce } from "@/types/communaute";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Échanges",
  description:
    "Les canaux des maraudes, des paroisses, des commerçants et des donateurs du cœur de Paris, avec les contacts utiles de chacun.",
};

const ICONES: Record<CanalId, LucideIcon> = {
  coordination: Footprints,
  paroisses: Church,
  commercants: Store,
  donateurs: HandCoins,
  acteurs: Users,
  noel: CalendarHeart,
};

function contactCommerce(c: Commerce): Contact {
  const moyens = moyensDeContact(c.contact);
  return {
    id: c.id,
    nom: c.nom,
    detail: `${TYPES_COMMERCE[c.type]} · ${c.offres.map((o) => OFFRES_COMMERCE[o].libelle).join(", ")}`,
    adresse: c.adresse,
    telephone: moyens.find((m) => m.type === "tel")?.libelle,
    email: moyens.find((m) => m.type === "email")?.libelle,
    site: c.site_web,
    lien: c.lat !== undefined ? { href: `/carte?commerce=${c.id}`, libelle: "Sur la carte" } : undefined,
    exemple: c.exemple,
  };
}

export default async function PageEchanges({ searchParams }: { searchParams: Promise<{ canal?: string }> }) {
  const { canal: demande } = await searchParams;
  const canal: CanalId = CANAUX_ECHANGES.includes(demande as CanalId) ? (demande as CanalId) : CANAUX_FAMILLES[0];
  const initial = await listerMessages(canal);
  const infos = CANAUX[canal];

  // Les contacts de la famille d'acteurs du canal (coordonnées publiques seulement).
  let contacts: React.ReactNode = null;
  if (canal === "coordination") {
    const { actions } = await getActionsCoeur();
    const organismes = organismesDepuisActions(actions.filter((a) => genreAction(a) === "maraude"));
    contacts = (
      <ContactsCanal titre="Les contacts des maraudes">
        <AnnuaireOrganismes organismes={organismes} />
      </ContactsCanal>
    );
  } else if (canal === "paroisses") {
    contacts = (
      <ContactsCanal
        titre="Les contacts des paroisses"
        contacts={paroisses.map((p) => ({
          id: p.id,
          nom: p.nom,
          detail: p.quartier,
          adresse: p.adresse,
          telephone: p.telephone,
          email: p.email,
          site: p.site_web,
          lien: { href: `/carte?paroisse=${p.id}`, libelle: "Sur la carte" },
        }))}
      />
    );
  } else if (canal === "commercants" || canal === "donateurs") {
    const tous = [...(await listerCommercesApprouves()), ...exemples];
    if (canal === "commercants") {
      contacts = <ContactsCanal titre="Les contacts des commerçants" contacts={tous.map(contactCommerce)} />;
    } else {
      const collecte = tous.filter((c) => c.offres.some((o) => o === "collecte" || o === "vetements" || o === "hygiene"));
      contacts = (
        <ContactsCanal titre="Où déposer ses dons" contacts={collecte.map(contactCommerce)}>
          <p className="mb-4 text-sm leading-relaxed text-encre-douce">
            Ce qui aide le plus en ce moment : {NOEL.dons.map((d) => d.toLowerCase()).join(", ")}. Les associations du canal
            Maraudes disent aussi ce qui leur manque, au jour le jour.
          </p>
        </ContactsCanal>
      );
    }
  }

  const lienCanal = (id: CanalId) => {
    const actif = id === canal;
    const IconeCanal = ICONES[id];
    return (
      <Link
        key={id}
        href={`/echanges?canal=${id}`}
        aria-current={actif ? "page" : undefined}
        className={`flex flex-shrink-0 items-start gap-3 rounded-2xl border px-4 py-3 transition-colors lg:flex-shrink ${
          actif ? "border-encre bg-encre text-white" : "border-sable bg-papier hover:border-or"
        }`}
      >
        <IconeCanal className={`mt-0.5 h-4 w-4 flex-shrink-0 ${actif ? "text-or" : "text-coeur"}`} aria-hidden />
        <span>
          <span className="block font-semibold">{CANAUX[id].nom}</span>
          <span className={`mt-0.5 hidden text-sm leading-snug lg:block ${actif ? "text-white/75" : "text-encre-douce"}`}>
            {CANAUX[id].description}
          </span>
        </span>
      </Link>
    );
  };

  return (
    <>
      <EnTete icone={MessagesSquare} surtitre="Échanges" titre="Les canaux des acteurs de la solidarité">
        <p>
          Un canal par famille d’acteurs, avec les contacts utiles : les maraudes, les paroisses, les commerçants et les
          donateurs du cœur de Paris s’y parlent et s’organisent. Chaque canal est ouvert à tous.
        </p>
      </EnTete>
      <div className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[18rem_1fr]">
        <aside className="flex min-w-0 flex-col gap-4">
          <nav aria-label="Canaux" className="flex flex-col gap-3">
            <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {CANAUX_FAMILLES.map(lienCanal)}
            </div>
            <p className="mt-1 hidden text-xs font-bold uppercase tracking-[0.14em] text-encre-douce lg:block">Aussi</p>
            <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {CANAUX_AUSSI.map(lienCanal)}
            </div>
          </nav>

          <div className="hidden rounded-3xl border border-sable bg-creme-fonce p-5 text-sm leading-relaxed text-encre-douce lg:block">
            <p className="flex items-center gap-2 font-bold text-encre">
              <ShieldCheck className="h-4 w-4 text-sauge" aria-hidden />
              Un lieu sûr
            </p>
            <p className="mt-2">
              Pas de nom, de photo ni d’information de santé sur une personne accompagnée. Un message déplacé ? Signalez-le :
              il est masqué après plusieurs signalements.
            </p>
            <Link href="/charte" className="mt-2 inline-flex items-center gap-1 font-semibold text-coeur hover:underline">
              Lire la charte
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <Link
            href="/signaler"
            className="hidden items-start gap-3 rounded-3xl bg-coeur p-5 text-white shadow-chaude hover:bg-coeur-fonce lg:flex"
          >
            <Megaphone className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden />
            <span className="text-sm leading-relaxed">
              <strong className="block text-base">Quelqu’un a besoin d’aide ?</strong>
              Utilisez plutôt le signalement : il reste visible jusqu’à ce que quelqu’un s’en charge.
            </span>
          </Link>
        </aside>

        <section aria-labelledby="titre-canal" className="flex min-w-0 flex-col gap-4">
          <div>
            <h2 id="titre-canal" className="font-display text-2xl font-semibold">
              {infos.nom}
            </h2>
            <p className="mt-1 text-encre-douce">{infos.description}</p>
          </div>
          {contacts}
          <AvisDemo persistant={store.infos().persistant} />
          <Canal key={canal} canal={canal} initial={initial} roleParDefaut={ROLE_PAR_CANAL[canal]} />
        </section>
      </div>
    </>
  );
}
