import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Church, Globe, Mail, MapPin, MessagesSquare, Phone } from "lucide-react";
import { Bougie } from "@/components/Icone";
import Canal from "@/components/communaute/Canal";
import AvisDemo from "@/components/ui/AvisDemo";
import EnTete from "@/components/ui/EnTete";
import { SourceInfo } from "@/components/ui/SourceFiche";
import { SOURCE_PAROISSES } from "@/data/paroisses";
import { CANAUX } from "@/data/canaux";
import { listerMessages } from "@/lib/communaute";
import { domaine, formatTelephone } from "@/lib/contact";
import { getActionsCoeur, paroissesAvecActions } from "@/lib/initiatives";
import { store } from "@/lib/store";
import { BOUTON_CONTOUR, BOUTON_COEUR } from "@/lib/styles";
import { plageHoraire, resumeJours } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Les paroisses du cœur de Paris",
  description:
    "Les accueils, repas et maraudes des paroisses du Châtelet, des Halles, du Marais et des îles, et un canal de dialogue ouvert aux associations et aux habitants.",
};

export default async function PageParoisses() {
  const [{ actions }, initial] = await Promise.all([getActionsCoeur(), listerMessages("paroisses")]);
  const liste = paroissesAvecActions(actions);
  const nbActions = liste.reduce((n, p) => n + p.actionsLiees.length, 0);

  return (
    <>
      <EnTete
        icone={Church}
        surtitre="Paroisses"
        titre="Les paroisses du cœur de Paris"
        actions={
          <>
            <a href="#dialogue" className={BOUTON_COEUR}>
              <MessagesSquare className="h-4 w-4" aria-hidden />
              Dialoguer avec les paroisses
            </a>
            <Link href="/carte?couche=paroisse" className={BOUTON_CONTOUR}>
              <MapPin className="h-4 w-4" aria-hidden />
              Sur la carte
            </Link>
          </>
        }
      >
        <p>
          {liste.length} paroisses, de Saint-Germain-l’Auxerrois à Saint-Étienne-du-Mont, au cœur du quartier. Elles
          portent ou accueillent {nbActions} repas, accueils et maraudes, et dialoguent ici avec les associations et les
          habitants.
        </p>
      </EnTete>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6">
        <section aria-labelledby="titre-liste">
          <h2 id="titre-liste" className="sr-only">
            Les paroisses
          </h2>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {liste.map((p) => (
              <li key={p.id} id={p.id} className="flex scroll-mt-24 flex-col rounded-3xl border border-sable bg-papier p-6 shadow-douce">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ECEAF7] text-[#4E4592]">
                    <Church className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-semibold leading-tight">{p.nom}</h3>
                    <p className="text-sm font-semibold text-[#4E4592]">{p.quartier}</p>
                  </div>
                </div>
                <p className="mt-3 leading-relaxed text-encre-douce">{p.presentation}</p>

                {p.actionsLiees.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-1.5">
                    {p.actionsLiees.map((a) => (
                      <li key={a.id}>
                        <Link href={`/action/${a.id}`} className="group flex items-center gap-2 rounded-xl bg-creme px-3 py-2 text-sm hover:bg-or-pale">
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-encre group-hover:text-coeur">{a.nom}</span>
                            <span className="block text-encre-douce">
                              {resumeJours(a.jours)} · {plageHoraire(a)}
                            </span>
                          </span>
                          <ArrowRight className="h-4 w-4 flex-shrink-0 text-encre-pale" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto flex flex-col gap-1.5 pt-4 text-sm text-encre">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
                    <Link href={`/carte?paroisse=${p.id}`} className="hover:text-coeur">
                      {p.adresse}
                    </Link>
                  </p>
                  {p.telephone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-or-fonce" aria-hidden />
                      <a href={`tel:${p.telephone.replace(/\s/g, "")}`} className="font-semibold hover:text-coeur">
                        {formatTelephone(p.telephone)}
                      </a>
                    </p>
                  )}
                  {p.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 flex-shrink-0 text-or-fonce" aria-hidden />
                      <a href={`mailto:${p.email}`} className="break-all font-semibold hover:text-coeur">
                        {p.email}
                      </a>
                    </p>
                  )}
                  {p.site_web && (
                    <p className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-or-fonce" aria-hidden />
                      <a href={p.site_web} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-coeur">
                        {domaine(p.site_web)}
                      </a>
                    </p>
                  )}
                </div>
                <SourceInfo {...SOURCE_PAROISSES} className="mt-4" />
              </li>
            ))}
          </ul>
        </section>

        <section id="dialogue" aria-labelledby="titre-dialogue" className="scroll-mt-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-coeur">Canal de dialogue</p>
              <h2 id="titre-dialogue" className="mt-1 font-display text-3xl font-semibold leading-tight">
                {CANAUX.paroisses.nom}
              </h2>
              <p className="mt-3 leading-relaxed text-encre-douce">{CANAUX.paroisses.description}</p>
              <p className="mt-3 leading-relaxed text-encre-douce">
                Curés, équipes solidarité, bénévoles des paroisses, associations et habitants : annoncez un accueil,
                cherchez des bras pour un repas, proposez un temps de prière ouvert à tous.
              </p>
              <Link
                href="/prieres"
                className="mt-6 flex items-center gap-4 rounded-3xl bg-encre p-5 text-white hover:bg-[#2f2725]"
              >
                <Bougie className="h-16 w-auto flex-shrink-0" />
                <span>
                  <strong className="block font-display text-lg">Confier une intention</strong>
                  <span className="text-sm text-white/70">Le lieu de prière de Cœur de Paris</span>
                </span>
              </Link>
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <AvisDemo persistant={store.infos().persistant} />
              <Canal canal="paroisses" initial={initial} roleParDefaut="paroisse" />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
