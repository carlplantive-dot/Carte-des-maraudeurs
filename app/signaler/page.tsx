import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import EspaceBesoins from "@/components/communaute/EspaceBesoins";
import AvisDemo from "@/components/ui/AvisDemo";
import BandeauUrgence from "@/components/ui/BandeauUrgence";
import EnTete from "@/components/ui/EnTete";
import { listerBesoinsPublics } from "@/lib/communaute";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Signaler un besoin",
  description:
    "Une personne a besoin d’aide dans le quartier ? Votre structure manque de quelque chose ? Signalez-le aux maraudes, associations et voisins du cœur de Paris.",
};

export default async function PageSignaler() {
  const initial = await listerBesoinsPublics();
  return (
    <>
      <EnTete icone={Megaphone} surtitre="Signaler" titre="Personne ne devrait rester sans réponse">
        <p>
          Vous avez croisé quelqu’un qui a froid, faim ou besoin de parler ? Votre association manque de bras ou de
          duvets ? Dites-le ici : les maraudes et les acteurs du quartier prennent le relais.
        </p>
      </EnTete>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
        <BandeauUrgence />
        <AvisDemo persistant={store.infos().persistant} />
        <EspaceBesoins initial={initial} />
      </div>
    </>
  );
}
