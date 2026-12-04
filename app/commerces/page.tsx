import type { Metadata } from "next";
import Link from "next/link";
import { HeartHandshake, Map, PenLine, Store } from "lucide-react";
import CarnetCommerces from "@/components/commerces/CarnetCommerces";
import FormulaireCommerce from "@/components/commerces/FormulaireCommerce";
import AvisDemo from "@/components/ui/AvisDemo";
import EnTete from "@/components/ui/EnTete";
import { commerces as exemples } from "@/data/commerces";
import { listerCommercesApprouves } from "@/lib/communaute";
import { store } from "@/lib/store";
import { BOUTON_CONTOUR, BOUTON_COEUR, CARTE } from "@/lib/styles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Commerces au grand cœur",
  description:
    "Le carnet d’adresses des commerçants du cœur de Paris qui donnent leurs invendus, offrent un café suspendu, un verre d’eau ou une prise pour recharger son téléphone.",
};

export default async function PageCommerces() {
  const valides = await listerCommercesApprouves();
  const tous = [...valides, ...exemples];
  const avecExemples = exemples.length > 0;
  return (
    <>
      <EnTete
        icone={Store}
        surtitre="Commerces"
        titre="Les commerces au grand cœur"
        actions={
          <>
            <Link href="/carte?couche=commerce" className={BOUTON_CONTOUR}>
              <Map className="h-4 w-4" aria-hidden />
              Voir sur la carte
            </Link>
            <a href="#inscription" className={BOUTON_COEUR}>
              <PenLine className="h-4 w-4" aria-hidden />
              Inscrire mon commerce
            </a>
          </>
        }
      >
        <p>
          Boulangers, cafetiers, épiciers, pharmaciens, coiffeurs : ils donnent leurs invendus, offrent un café
          suspendu, un verre d’eau, une prise pour recharger son téléphone. Le quartier leur doit beaucoup.
        </p>
      </EnTete>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6">
        <section aria-labelledby="titre-carnet">
          <h2 id="titre-carnet" className="sr-only">
            Le carnet d’adresses
          </h2>
          {avecExemples && (
            <p className="mb-6 rounded-2xl border border-dashed border-sable-fonce bg-papier/70 px-4 py-3 text-sm text-encre-douce">
              Les fiches marquées <strong>Exemple</strong> montrent à quoi ressemblera le carnet : elles laisseront la
              place aux commerçants partenaires au fil des inscriptions.
            </p>
          )}
          <CarnetCommerces commerces={tous} />
        </section>

        <section id="inscription" aria-labelledby="titre-inscription" className={`${CARTE} scroll-mt-20 grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <HeartHandshake className="h-10 w-10 text-coeur" aria-hidden />
            <h2 id="titre-inscription" className="mt-4 font-display text-3xl font-semibold leading-tight">
              Vous êtes commerçant ?
            </h2>
            <p className="mt-3 leading-relaxed text-encre-douce">
              Rejoignez le carnet : vos voisins sauront où orienter une personne, et les maraudes sauront où récupérer
              des dons. Même un petit geste compte : un verre d’eau, des toilettes, une prise électrique.
            </p>
            <p className="mt-3 text-sm text-encre-pale">Chaque fiche est relue par l’équipe avant publication.</p>
          </div>
          <div className="flex flex-col gap-4">
            <AvisDemo persistant={store.infos().persistant} />
            <FormulaireCommerce />
          </div>
        </section>
      </div>
    </>
  );
}
