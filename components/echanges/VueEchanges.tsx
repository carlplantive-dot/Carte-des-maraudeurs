import Link from "next/link";
import { ArrowLeft, ArrowRight, Globe, Map as IconeCarte, Megaphone, ShieldCheck, Users } from "lucide-react";
import Canal from "@/components/communaute/Canal";
import Contacts from "@/components/echanges/Contacts";
import IconeCanal, { APPARENCE_CANAL } from "@/components/echanges/IconeCanal";
import ListeCanaux from "@/components/echanges/ListeCanaux";
import { PuceProfil } from "@/components/echanges/Profil";
import AvisDemo from "@/components/ui/AvisDemo";
import { CANAUX, ROLE_PAR_CANAL } from "@/data/canaux";
import { joursAvantNoel } from "@/data/noel";
import { listerMessages } from "@/lib/communaute";
import { apercusCanaux, CARTE_DU_CANAL, contactsDuCanal, tourneesDuSoir } from "@/lib/echanges";
import { store } from "@/lib/store";
import { instantParis } from "@/lib/time";
import { aSuivre } from "@/data/coordination";
import { CanalId, TypeMessage } from "@/types/communaute";

/** « Qui passe où ce soir ? Les maraudes… » → « Qui passe où ce soir ? » */
function accroche(description: string): string {
  const m = description.match(/^.+?[?.:](?=\s|$)/);
  return (m ? m[0] : description).replace(/\s*:$/, "");
}

/**
 * Les Échanges, façon messagerie.
 * Téléphone : la liste des canaux (« liste »), ou une conversation plein écran.
 * Ordinateur : trois colonnes, les canaux, la conversation et les contacts.
 */
export default async function VueEchanges({
  canal,
  mode,
  typeInitial,
  ongletInitial,
}: {
  canal: CanalId;
  mode: "liste" | "conversation";
  typeInitial?: TypeMessage;
  ongletInitial?: "suivre" | "equipes";
}) {
  const [apercus, initial, contacts, ceSoir] = await Promise.all([apercusCanaux(), listerMessages(canal), contactsDuCanal(canal), tourneesDuSoir()]);
  // La coordination des maraudes en tête des Échanges (téléphone) : ce qui reste à suivre.
  const messagesMaraudes = canal === "coordination" ? initial.messages : (await listerMessages("coordination")).messages;
  const suivis = aSuivre(messagesMaraudes);
  const instant = instantParis();
  const joursNoel = joursAvantNoel(instant.annee, instant.mois, instant.quantieme);
  const infos = CANAUX[canal];
  const apparence = APPARENCE_CANAL[canal];
  const nbContacts = contacts?.fiches.length ?? 0;
  const persistant = store.infos().persistant;

  const lieuSur = (
    <Link
      href="/charte"
      className="flex items-center gap-3 rounded-[20px] border border-sable bg-creme-fonce p-3.5 text-encre transition-colors hover:border-or lg:items-start lg:rounded-[18px]"
    >
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-sauge-pale text-sauge lg:h-9 lg:w-9 lg:rounded-[11px]">
        <ShieldCheck className="h-5 w-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-[14.5px] leading-[1.35] text-encre-douce lg:text-sm lg:leading-[1.4]">
        <strong className="text-[15.5px] font-bold text-encre lg:text-[15px]">Un lieu sûr</strong>
        <span>
          Ni nom, ni photo, ni santé d’une personne accompagnée.
          <span className="hidden lg:inline"> Un message déplacé est masqué après plusieurs signalements.</span>
        </span>
        <span className="mt-0.5 hidden font-bold text-coeur lg:inline">Lire la charte</span>
      </span>
      <span className="whitespace-nowrap text-sm font-bold text-coeur lg:hidden">La charte</span>
    </Link>
  );

  const conversation = (
    <section
      aria-label={`Canal ${infos.nom}`}
      className={`${
        mode === "liste" ? "hidden" : "fixed inset-0 z-[1250] flex"
      } flex-col bg-creme-fonce lg:static lg:z-auto lg:flex lg:min-h-0 lg:min-w-0 lg:flex-1`}
    >
      <header className="flex-shrink-0 bg-nuit pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-16 items-center gap-2 pl-1 pr-3">
          <Link href="/echanges" aria-label="Retour aux canaux" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-white/10">
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden />
          </Link>
          <IconeCanal canal={canal} taille="sm" />
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <h1 className="truncate text-lg font-bold leading-[1.2]">{infos.nom}</h1>
            <span className="truncate text-[13.5px] text-nuit-doux">{accroche(infos.description)} · Ouvert à tous</span>
          </span>
          {contacts && (
            <Link
              href={`/echanges/${canal}/contacts`}
              className="inline-flex h-[38px] flex-shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3 text-sm font-bold hover:bg-white/10"
            >
              <Users className="h-4 w-4" aria-hidden />
              Contacts
              <span className="text-[13px] font-semibold text-nuit-doux">{nbContacts}</span>
            </Link>
          )}
        </div>
      </header>

      <div className="hidden flex-shrink-0 items-center gap-3.5 border-b border-sable bg-papier px-6 py-3.5 lg:flex">
        <IconeCanal canal={canal} taille="md" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-xl font-bold leading-[1.2] text-encre">{infos.nom}</h2>
          <span className="truncate text-[14.5px] text-encre-douce">{infos.description}</span>
        </span>
        <span className="inline-flex h-8 flex-shrink-0 items-center gap-1.5 rounded-full bg-sauge-pale px-3 text-[13.5px] font-bold text-sauge-fonce">
          <Globe className="h-4 w-4" aria-hidden />
          Ouvert à tous
        </span>
      </div>

      {!persistant && (
        <div className="flex-shrink-0 px-3 pt-3 lg:px-6">
          <div className="mx-auto max-w-[760px]">
            <AvisDemo persistant={persistant} />
          </div>
        </div>
      )}

      <Canal
        key={canal}
        canal={canal}
        initial={initial}
        roleParDefaut={ROLE_PAR_CANAL[canal]}
        surOrdinateurSeulement={mode === "liste"}
        ceSoir={canal === "coordination" ? ceSoir : undefined}
        typeInitial={typeInitial}
        ongletInitial={ongletInitial}
      />
    </section>
  );

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-72px)] lg:flex-none lg:flex-row lg:overflow-hidden">
      <aside
        className={`${mode === "liste" ? "flex" : "hidden lg:flex"} min-w-0 flex-col lg:w-[320px] lg:flex-shrink-0 lg:border-r lg:border-sable lg:bg-papier`}
      >
        <div className="flex items-center justify-end gap-3 px-4 pb-2 pt-3 lg:justify-between lg:px-[22px] lg:pb-3.5 lg:pt-6">
          <h1 className="max-lg:sr-only font-display text-[30px] font-extrabold leading-none tracking-[-0.02em] text-encre lg:text-[28px]">Échanges</h1>
          <PuceProfil />
        </div>
        <div className="lg:hidden">
          <ListeCanaux apercus={apercus} variante="telephone" joursNoel={joursNoel} ceSoir={ceSoir} suivis={suivis} />
        </div>
        <div className="hidden min-h-0 flex-1 overflow-y-auto lg:block">
          <ListeCanaux apercus={apercus} actif={canal} variante="ordinateur" joursNoel={joursNoel} />
        </div>
        <div className="flex flex-col gap-2.5 px-4 pb-6 pt-6 lg:px-4 lg:pb-4 lg:pt-3">
          {lieuSur}
          <Link
            href="/signaler"
            className="flex items-center gap-3 rounded-[20px] bg-coeur p-3.5 text-white shadow-[0_14px_28px_-18px_rgb(201_36_44/0.7)] transition-colors hover:bg-coeur-fonce lg:hidden"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Megaphone className="h-5 w-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-[14.5px] leading-[1.35] text-white/85">
              <strong className="text-[15.5px] font-bold text-white">Quelqu’un a besoin d’aide ?</strong>
              Le signalement reste visible jusqu’à ce que quelqu’un s’en charge.
            </span>
            <ArrowRight className="h-5 w-5 flex-shrink-0" aria-hidden />
          </Link>
        </div>
      </aside>

      {conversation}

      {contacts && (
        <aside aria-labelledby="titre-contacts" className="hidden min-h-0 w-[300px] flex-shrink-0 flex-col border-l border-sable bg-papier lg:flex">
          <div className="flex flex-col gap-3 px-4 pb-1 pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="titre-contacts" className="text-base font-bold text-encre">
                Contacts <span className="text-[15px] font-semibold text-encre-douce">{nbContacts}</span>
              </h2>
              {CARTE_DU_CANAL[canal] && (
                <Link href={CARTE_DU_CANAL[canal]} className="inline-flex items-center gap-1.5 text-sm font-bold text-coeur hover:underline">
                  <IconeCarte className="h-4 w-4" aria-hidden />
                  Sur la carte
                </Link>
              )}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <Contacts fiches={contacts.fiches} couleur={apparence.couleur} fond={apparence.fond} intro={contacts.intro} compact />
          </div>
        </aside>
      )}
    </div>
  );
}
