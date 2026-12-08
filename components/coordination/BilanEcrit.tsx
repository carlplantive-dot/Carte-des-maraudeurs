"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Mail, Plus } from "lucide-react";
import { useProfil } from "@/components/echanges/Profil";
import { LIEUX_CLES } from "@/data/lieux";
import { destinataireBilan, SIAO } from "@/data/samuSocial";

/**
 * Le bilan écrit d'une situation inquiétante, en cinq étapes : l'e-mail
 * s'ouvre déjà rempli dans la messagerie de la personne qui signale. Rien
 * n'est envoyé ni gardé par l'application. Les informations demandées suivent
 * la présentation du Samusocial de Paris (« Soirée Maraudes Jeunes »,
 * 21 janvier 2025, p. 32 et 41).
 */

type Accord = "oui" | "non" | "pas-demande";

const VULNERABILITES = [
  { court: "Santé physique", long: "Santé physique (blessure, maladie, douleur)" },
  { court: "Santé psychique", long: "Santé psychique" },
  { court: "Hygiène", long: "Hygiène très dégradée" },
  { court: "Demande d’abri", long: "Demande de mise à l’abri" },
  { court: "Droits, démarches", long: "Accès aux droits, démarches" },
  { court: "Très isolée", long: "Personne très isolée, situation qui se dégrade" },
];

const ARRONDISSEMENTS = ["1er", "2e", "3e", "4e", "5e", "6e"];

const CHAMP =
  "block w-full min-w-0 rounded-2xl border border-[#DADDE3] bg-white px-3.5 py-3 text-[16px] text-nuit placeholder:text-[#9AA0AC] focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";
const ETIQUETTE = "text-[14px] font-bold text-nuit";
const AIDE = "text-[13.5px] leading-snug text-[#6B7280]";
const ETAPE = "font-display text-[17px] font-extrabold text-nuit";
const CHIP = "inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14.5px] font-bold transition-colors";
const CHIP_OFF = "bg-white text-nuit ring-1 ring-[#DADDE3] hover:ring-nuit";

function maintenantLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function dateLisible(v: string): string {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    .format(d)
    .replace(":", " h ");
}

/** Le modèle vide, pour qui préfère tout écrire dans sa messagerie. */
const MODELE_VIDE = [
  "Bonjour,",
  "",
  "Je vous signale la situation d’une personne rencontrée à la rue.",
  "",
  "LIEU DE LA RENCONTRE",
  "Lieu précis : …",
  "Arrondissement : …",
  "Date et heure : …",
  "",
  "LA PERSONNE",
  "Description physique : …",
  "Prénom, nom, âge (si elle les a dits) : …",
  "Habitudes (pour la retrouver) : …",
  "Déjà suivie par une maraude ou un service : …",
  "",
  "CE QUI INQUIÈTE",
  "…",
  "",
  "Accord de la personne pour ce signalement : …",
  "",
  "QUI SIGNALE",
  "Nom : …",
  "Maraude : …",
  "Pour me recontacter : …",
  "",
  "Merci de votre retour.",
].join("\n");

const lienMail = (sujet: string, corps: string) => `mailto:${destinataireBilan()}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;

export default function BilanEcrit() {
  const [profil] = useProfil();
  const [accord, setAccord] = useState<Accord | null>(null);
  const [quand, setQuand] = useState("");
  const [autreMoment, setAutreMoment] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'heure du téléphone, après l'affichage
    setQuand(maintenantLocal());
  }, []);
  const [lieu, setLieu] = useState("");
  const [arrondissement, setArrondissement] = useState("");
  const [description, setDescription] = useState("");
  const [identiteOuverte, setIdentiteOuverte] = useState(false);
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [sexe, setSexe] = useState("");
  const [age, setAge] = useState("");
  const [habitudes, setHabitudes] = useState("");
  const [suivie, setSuivie] = useState("");
  const [vulnerabilites, setVulnerabilites] = useState<string[]>([]);
  const [demandes, setDemandes] = useState("");
  const [auteur, setAuteur] = useState("");
  const [structure, setStructure] = useState<string | null>(null);
  const [rappel, setRappel] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  // La maraude retenue sur ce téléphone (Coordination), tant qu'on n'en écrit pas une autre.
  const maraude = structure ?? profil?.organisation ?? "";

  const basculer = (v: string) => setVulnerabilites((l) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]));

  const ligne = (titre: string, valeur: string) => (valeur.trim() ? `${titre} : ${valeur.trim()}` : null);
  const identite = [prenom, nom].filter((x) => x.trim()).join(" ");
  const sujet = `Signalement · ${[lieu.trim(), arrondissement ? `Paris ${arrondissement}` : ""].filter(Boolean).join(", ") || "personne à la rue"}`;
  const texte = [
    "Bonjour,",
    "",
    "Je vous signale la situation d’une personne rencontrée à la rue.",
    "",
    "LIEU DE LA RENCONTRE",
    ligne("Lieu précis", lieu),
    ligne("Arrondissement", arrondissement ? `Paris ${arrondissement}` : ""),
    ligne("Date et heure", dateLisible(quand)),
    "",
    "LA PERSONNE",
    ligne("Description physique", description),
    ligne("Prénom, nom", identite),
    ligne("Sexe", sexe),
    ligne("Âge ou date de naissance", age),
    ligne("Habitudes (pour la retrouver)", habitudes),
    ligne("Déjà suivie par une maraude ou un service", suivie),
    "",
    "CE QUI INQUIÈTE",
    vulnerabilites.length ? VULNERABILITES.filter((v) => vulnerabilites.includes(v.court)).map((v) => `- ${v.long}`).join("\n") : null,
    ligne("Demandes formulées, état de santé, éléments utiles", demandes),
    "",
    `Accord de la personne pour ce signalement : ${accord === "oui" ? "oui" : accord === "non" ? "non (situation signalée malgré tout, voir ci-dessus)" : "pas pu lui demander"}`,
    "",
    "QUI SIGNALE",
    ligne("Nom", auteur),
    ligne("Maraude", maraude),
    ligne("Pour me recontacter", rappel),
    "",
    "Merci de votre retour.",
  ]
    .filter((l) => l !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

  const verifier = (): boolean => {
    setErreur(null);
    if (!accord) return (setErreur("Étape 1 : indiquez si la personne est d’accord."), false);
    if (lieu.trim().length < 3) return (setErreur("Étape 2 : indiquez le lieu précis."), false);
    if (description.trim().length < 5) return (setErreur("Étape 3 : décrivez la personne, pour que l’équipe la retrouve."), false);
    if (!vulnerabilites.length && demandes.trim().length < 5) return (setErreur("Étape 4 : dites ce qui vous inquiète."), false);
    if (auteur.trim().length < 2) return (setErreur("Étape 5 : indiquez votre nom, pour qu’on puisse vous recontacter."), false);
    return true;
  };

  const copier = async () => {
    if (!verifier()) return;
    try {
      await navigator.clipboard.writeText(`${sujet}\n\n${texte}`);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      setErreur("La copie n’a pas marché : sélectionnez le texte de l’aperçu à la main.");
    }
  };

  const choixAccord = (v: Accord, libelle: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={accord === v}
      onClick={() => setAccord(v)}
      className={`flex min-h-11 items-center justify-center rounded-2xl px-2 py-2 text-center text-[14.5px] font-bold leading-tight transition-colors ${
        accord === v ? "bg-nuit text-white" : CHIP_OFF
      }`}
    >
      {libelle}
    </button>
  );

  return (
    <>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pb-6 pt-4 lg:px-6">
        <p className={AIDE}>Rien n’est gardé par l’application : l’e-mail part de votre messagerie.</p>

        <section className="flex flex-col gap-2">
          <h2 className={ETAPE}>1. Son accord</h2>
          <div role="radiogroup" aria-label="Accord de la personne" className="grid grid-cols-3 gap-2">
            {choixAccord("oui", "Oui")}
            {choixAccord("non", "Non")}
            {choixAccord("pas-demande", "Pas pu demander")}
          </div>
          {accord === "non" && <p className={AIDE}>Respectez son choix. Signalez quand même si la situation est très dégradée, en le précisant.</p>}
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className={ETAPE}>2. Où et quand</h2>
          <div className="flex flex-wrap gap-1.5">
            {LIEUX_CLES.map((l) => {
              const actif = lieu.startsWith(l.nom);
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => setLieu(actif ? "" : l.nom)}
                  className={`${CHIP} ${actif ? "bg-nuit text-white" : CHIP_OFF}`}
                >
                  {actif && <Check className="h-4 w-4 text-or" aria-hidden />}
                  {l.court}
                </button>
              );
            })}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="sr-only">Lieu précis</span>
            <input value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Lieu précis : adresse, repère, sous un porche…" className={CHAMP} />
          </label>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Arrondissement">
            <span className={`${ETIQUETTE} mr-1`}>Paris</span>
            {ARRONDISSEMENTS.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={arrondissement === a}
                onClick={() => setArrondissement(arrondissement === a ? "" : a)}
                className={`${CHIP} h-9 px-3 ${arrondissement === a ? "bg-nuit text-white" : CHIP_OFF}`}
              >
                {a}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={!autreMoment}
              onClick={() => {
                setAutreMoment(false);
                setQuand(maintenantLocal());
              }}
              className={`${CHIP} ${!autreMoment ? "bg-nuit text-white" : CHIP_OFF}`}
            >
              {!autreMoment && <Check className="h-4 w-4 text-or" aria-hidden />}
              Maintenant
            </button>
            <button type="button" aria-pressed={autreMoment} onClick={() => setAutreMoment(true)} className={`${CHIP} ${autreMoment ? "bg-nuit text-white" : CHIP_OFF}`}>
              {autreMoment && <Check className="h-4 w-4 text-or" aria-hidden />}
              Autre moment
            </button>
            {!autreMoment && <span className="text-[14.5px] font-semibold text-nuit">{dateLisible(quand)}</span>}
          </div>
          {autreMoment && (
            <input type="datetime-local" value={quand} onChange={(e) => setQuand(e.target.value)} aria-label="Date et heure" className={`${CHAMP} h-12 py-0`} />
          )}
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className={ETAPE}>3. La personne</h2>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Sa description, pour la retrouver</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Taille, cheveux, vêtements, affaires, animal…"
              className={CHAMP}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Ses habitudes</span>
            <input value={habitudes} onChange={(e) => setHabitudes(e.target.value)} placeholder="Là chaque soir après 21 h, depuis 2 semaines…" className={CHAMP} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Déjà suivie par une maraude ou un service ?</span>
            <input value={suivie} onChange={(e) => setSuivie(e.target.value)} placeholder="Laquelle, ou « non », ou « ne sait pas »" className={CHAMP} />
          </label>
          {identiteOuverte ? (
            <div className="flex flex-col gap-2">
              <p className={AIDE}>Seulement si elle vous les a dits :</p>
              <div className="grid grid-cols-2 gap-2">
                <input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Prénom" aria-label="Prénom" className={CHAMP} />
                <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" aria-label="Nom" className={CHAMP} />
                <select value={sexe} onChange={(e) => setSexe(e.target.value)} aria-label="Sexe" className={`${CHAMP} h-[50px] py-0`}>
                  <option value="">Sexe</option>
                  <option>Femme</option>
                  <option>Homme</option>
                  <option>Autre ou ne sait pas</option>
                </select>
                <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="Âge" aria-label="Âge ou date de naissance" className={CHAMP} />
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setIdentiteOuverte(true)} className="flex items-center gap-1.5 self-start py-1 text-[14.5px] font-bold text-[#2F6FC0]">
              <Plus className="h-4 w-4" aria-hidden /> Prénom, nom, âge, s’il vous les a dits
            </button>
          )}
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className={ETAPE}>4. Ce qui vous inquiète</h2>
          <div className="flex flex-wrap gap-1.5">
            {VULNERABILITES.map(({ court }) => {
              const actif = vulnerabilites.includes(court);
              return (
                <button
                  key={court}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => basculer(court)}
                  className={`${CHIP} ${actif ? "bg-[#5B3FB0] text-white" : CHIP_OFF}`}
                >
                  {actif && <Check className="h-4 w-4" aria-hidden />}
                  {court}
                </button>
              );
            })}
          </div>
          <textarea
            value={demandes}
            onChange={(e) => setDemandes(e.target.value)}
            rows={2}
            placeholder="Ce qu’elle demande, son état, ce que vous avez vu"
            aria-label="Ce qu’elle demande, son état, ce que vous avez vu"
            className={CHAMP}
          />
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className={ETAPE}>5. Vous</h2>
          <div className="grid grid-cols-2 gap-2">
            <input value={auteur} onChange={(e) => setAuteur(e.target.value)} placeholder="Votre nom" aria-label="Votre nom" className={CHAMP} />
            <input value={maraude} onChange={(e) => setStructure(e.target.value)} placeholder="Votre maraude" aria-label="Votre maraude" className={CHAMP} />
          </div>
          <input
            value={rappel}
            onChange={(e) => setRappel(e.target.value)}
            placeholder="Téléphone ou e-mail pour vous rappeler"
            aria-label="Pour vous recontacter"
            className={CHAMP}
          />
        </section>

        <section className="flex flex-col gap-2">
          <h2 className={ETAPE}>L’e-mail</h2>
          <div className="rounded-[18px] bg-white px-3.5 py-3 ring-1 ring-[#E4E6EB]">
            <p className="text-[13px] text-[#6B7280]">
              À : <strong className="break-all text-[#2F6FC0]">{SIAO.email}</strong>
            </p>
            <p className="mt-0.5 text-[14px] font-bold text-nuit">{sujet}</p>
            <pre className="mt-1 max-h-[260px] overflow-y-auto whitespace-pre-wrap font-sans text-[13.5px] leading-snug text-[#3A4150]">{texte}</pre>
          </div>
          {SIAO.provisoire && (
            <p className={AIDE}>Adresse provisoire : en attendant la vraie, l’e-mail s’ouvre sans destinataire. Ajoutez-le dans votre messagerie.</p>
          )}
          <button type="button" onClick={() => void copier()} className="flex h-11 items-center justify-center gap-2 text-[14.5px] font-bold text-nuit">
            {copie ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copie ? "Texte copié" : "Copier le texte"}
          </button>
          <a href={lienMail("Signalement · personne à la rue", MODELE_VIDE)} className="text-center text-[14px] font-semibold text-[#2F6FC0] underline underline-offset-2">
            Ou ouvrir le modèle vide dans ma messagerie
          </a>
        </section>
      </div>

      <div className="sticky bottom-0 z-10 border-t border-[#E4E6EB] bg-white px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 lg:rounded-t-2xl">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          {erreur && (
            <p role="alert" className="rounded-xl bg-coeur-pale px-3.5 py-2 text-[14.5px] font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
          <a
            href={lienMail(sujet, texte)}
            onClick={(e) => {
              if (!verifier()) e.preventDefault();
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-or font-display text-[17px] font-extrabold text-nuit transition-colors hover:bg-or-vif"
          >
            <Mail className="h-5 w-5" aria-hidden />
            Ouvrir l’e-mail prêt à envoyer
          </a>
        </div>
      </div>
    </>
  );
}
