import type { Metadata } from "next";
import BilanEcrit from "@/components/coordination/BilanEcrit";
import EcranSignaler from "@/components/coordination/EcranSignaler";
import { SIAO } from "@/data/samuSocial";

export const metadata: Metadata = {
  title: "Bilan écrit · Signaler une situation inquiétante",
  description: "Un bilan écrit au Samu social en cinq étapes : l’e-mail s’ouvre déjà rempli dans votre messagerie. Rien n’est gardé par l’application.",
};

export default function PageBilanEcrit() {
  return (
    <EcranSignaler titre="Bilan écrit" sousTitre={`Envoyé à ${SIAO.email}`} retour="/coordination/samu-social" libelleRetour="Signaler une situation inquiétante">
      <BilanEcrit />
    </EcranSignaler>
  );
}
