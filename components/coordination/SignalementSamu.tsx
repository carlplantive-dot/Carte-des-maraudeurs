"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Mail, Phone, ShieldCheck } from "lucide-react";
import { LIEUX_CLES } from "@/data/lieux";
import { lireCode, memoriserCode } from "@/lib/client/codeMaraudes";
import { requete } from "@/lib/client/requete";

/**
 * Signaler une personne à la rue au Samu social : quand appeler, quand
 * écrire, et un e-mail de signalement complet préparé sur le téléphone.
 * Rien n'est envoyé ni gardé par l'application : le texte part de la
 * messagerie de la personne qui signale. Les informations demandées suivent
 * la présentation du Samusocial de Paris (« Soirée Maraudes Jeunes »,
 * 21 janvier 2025, p. 32 et 41).
 */

type Contacts = { telephone: string; email: string };
type Accord = "oui" | "non" | "pas-demande";

const VULNERABILITES = [
  "Santé physique (blessure, maladie, douleur)",
  "Santé psychique",
  "Hygiène très dégradée",
  "Demande de mise à l’abri",
  "Accès aux droits, démarches",
  "Personne très isolée, situation qui se dégrade",
] as const;

const ARRONDISSEMENTS = ["1er", "2e", "3e", "4e", "5e", "6e", "Autre"];

const CHAMP =
  "block w-full rounded-2xl border border-sable-fonce bg-creme px-4 py-3 text-[16px] text-encre placeholder:text-encre-pale focus:border-or focus:outline-none focus:ring-4 focus:ring-or/25";
const ETIQUETTE = "text-[14.5px] font-bold text-encre";
const AIDE = "text-[13.5px] leading-snug text-encre-douce";

function maintenantLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function dateLisible(v: string): string {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(d);
}

export default function SignalementSamu() {
  // Les coordonnées réservées aux équipes.
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [code, setCode] = useState("");
  const [etatCode, setEtatCode] = useState<"inconnu" | "verification" | "faux" | "inactif">("inconnu");
  const [messageCode, setMessageCode] = useState<string | null>(null);

  const ouvrir = async (c: string, silencieux = false) => {
    if (!c.trim()) return;
    setEtatCode("verification");
    const r = await requete<Contacts>("/api/samu-social", { jeton: c.trim() });
    if (r.ok && r.donnees) {
      setContacts(r.donnees);
      memoriserCode(c.trim());
      setEtatCode("inconnu");
      setMessageCode(null);
      return;
    }
    if (r.statut === 503) setEtatCode("inactif");
    else setEtatCode(silencieux ? "inconnu" : "faux");
    if (!silencieux) setMessageCode(r.erreur ?? "Connexion impossible.");
  };
  useEffect(() => {
    const garde = lireCode();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- le code gardé sur le téléphone ouvre tout seul les coordonnées
    if (garde) void ouvrir(garde, true);
  }, []);

  // Le signalement.
  const [accord, setAccord] = useState<Accord | null>(null);
  const [quand, setQuand] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'heure du téléphone, après l'affichage
    setQuand(maintenantLocal());
  }, []);
  const [lieu, setLieu] = useState("");
  const [arrondissement, setArrondissement] = useState("");
  const [descriptionLieu, setDescriptionLieu] = useState("");
  const [description, setDescription] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [sexe, setSexe] = useState("");
  const [age, setAge] = useState("");
  const [vulnerabilites, setVulnerabilites] = useState<string[]>([]);
  const [demandes, setDemandes] = useState("");
  const [habitudes, setHabitudes] = useState("");
  const [suivie, setSuivie] = useState("");
  const [auteur, setAuteur] = useState("");
  const [structure, setStructure] = useState("");
  const [rappel, setRappel] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);

  const basculer = (v: string) => setVulnerabilites((l) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]));

  const ligne = (titre: string, valeur: string) => (valeur.trim() ? `${titre} : ${valeur.trim()}` : null);
  const identite = [prenom, nom].filter((x) => x.trim()).join(" ");
  const sujet = `Signalement · ${[lieu.trim(), arrondissement && arrondissement !== "Autre" ? `Paris ${arrondissement}` : ""].filter(Boolean).join(", ") || "personne à la rue"}`;
  const texte = [
    "Bonjour,",
    "",
    "Je vous signale la situation d’une personne rencontrée à la rue.",
    "",
    "LIEU DE LA RENCONTRE",
    ligne("Lieu précis", lieu),
    ligne("Arrondissement", arrondissement && arrondissement !== "Autre" ? `Paris ${arrondissement}` : arrondissement),
    ligne("Description du lieu", descriptionLieu),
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
    "VULNÉRABILITÉ ET MOTIF DU SIGNALEMENT",
    vulnerabilites.length ? vulnerabilites.map((v) => `- ${v}`).join("\n") : null,
    ligne("Demandes formulées, état de santé, éléments utiles", demandes),
    "",
    `Accord de la personne pour ce signalement : ${accord === "oui" ? "oui" : accord === "non" ? "non (situation signalée malgré tout, voir ci-dessus)" : "pas pu lui demander"}`,
    "",
    "QUI SIGNALE",
    ligne("Nom", auteur),
    ligne("Structure / maraude", structure),
    ligne("Pour me recontacter", rappel),
    "",
    "Merci de votre retour.",
  ]
    .filter((l) => l !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

  const verifier = (): boolean => {
    setErreur(null);
    if (!accord) return (setErreur("Indiquez si la personne est d’accord pour ce signalement."), false);
    if (lieu.trim().length < 3) return (setErreur("Indiquez le lieu précis de la rencontre."), false);
    if (description.trim().length < 5) return (setErreur("Décrivez la personne, pour que l’équipe la retrouve."), false);
    if (!vulnerabilites.length && demandes.trim().length < 5) return (setErreur("Dites ce qui vous inquiète ou ce qu’elle demande."), false);
    if (auteur.trim().length < 2) return (setErreur("Indiquez votre nom, pour qu’on puisse vous recontacter."), false);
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
  const lienMail = contacts ? `mailto:${contacts.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte)}` : null;

  const choixAccord = (v: Accord, libelle: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={accord === v}
      onClick={() => setAccord(v)}
      className={`min-h-11 rounded-2xl border-[1.5px] px-3 py-2 text-[15px] font-bold leading-tight transition-colors ${
        accord === v ? "border-nuit bg-nuit text-white" : "border-sable-fonce bg-papier text-encre hover:border-nuit"
      }`}
    >
      {libelle}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* ── Quand appeler, quand écrire ─────────────────────────────── */}
      <section aria-labelledby="titre-quand" className="flex flex-col gap-2.5">
        <h2 id="titre-quand" className="px-1 font-display text-[19px] font-extrabold text-nuit">
          Appeler ou écrire ?
        </h2>
        <ul className="flex flex-col overflow-hidden rounded-[18px] border border-sable bg-papier">
          <li className="flex gap-3 border-b border-sable p-3.5">
            <a href="tel:112" className="flex h-12 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-coeur font-display text-[19px] font-extrabold text-white">
              112
            </a>
            <p className="text-[14.5px] leading-snug text-encre">
              <strong>Danger pour sa vie</strong> : inconscience, malaise, crise d’épilepsie, blessure grave. Appelez tout de suite (ou le 15) et restez près
              d’elle.
            </p>
          </li>
          <li className="flex gap-3 border-b border-sable p-3.5">
            <a href="tel:115" className="flex h-12 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-nuit font-display text-[19px] font-extrabold text-white">
              115
            </a>
            <p className="text-[14.5px] leading-snug text-encre">
              <strong>Elle demande un abri pour ce soir.</strong> Le 115 est gratuit, 24 h/24 : elle peut appeler elle-même, ou avec votre aide.
            </p>
          </li>
          <li className="flex gap-3 p-3.5">
            <span className="flex h-12 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-or-pale text-or-fonce">
              <Mail className="h-6 w-6" aria-hidden />
            </span>
            <p className="text-[14.5px] leading-snug text-encre">
              <strong>Une situation qui inquiète</strong> : santé physique ou psychique, hygiène, isolement, une personne qui reste au même endroit soir après
              soir, ou qui a besoin d’accéder à ses droits. Faites un <strong>signalement écrit</strong> à la veille sociale du Samu social (ci-dessous).{" "}
              <strong>Dans le doute, signalez.</strong>
            </p>
          </li>
        </ul>
        <div className="rounded-[18px] bg-creme-fonce px-3.5 py-3 text-[14px] leading-snug text-encre">
          <p className="font-bold text-nuit">Avant de signaler</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>Demandez-lui son accord, autant que possible, et ce dont elle a besoin.</li>
            <li>Demandez si elle est déjà suivie par une maraude ou un service.</li>
            <li>Pour une douche, un repas, un travailleur social : une orientation suffit souvent (Orienter vers une aide).</li>
            <li>Un refus d’aide n’est pas de l’hostilité : respectez son choix et son rythme.</li>
            <li>Plus le signalement est précis et étayé, plus la réponse est adaptée.</li>
          </ul>
        </div>
      </section>

      {/* ── Les coordonnées réservées ─────────────────────────────── */}
      <section aria-labelledby="titre-contacts" className="flex flex-col gap-2.5 rounded-[18px] border border-sable bg-papier p-3.5">
        <h2 id="titre-contacts" className="flex items-center gap-2 font-display text-[17px] font-extrabold text-nuit">
          <ShieldCheck className="h-5 w-5 text-sauge-fonce" aria-hidden />
          Coordonnées des partenaires de la veille sociale
        </h2>
        {contacts ? (
          <div className="flex flex-col gap-2">
            <a href={`tel:${contacts.telephone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-2xl bg-creme px-3.5 py-2.5 hover:bg-creme-fonce">
              <Phone className="h-5 w-5 flex-shrink-0 text-nuit" aria-hidden />
              <span className="min-w-0">
                <span className="block font-display text-[17px] font-extrabold text-nuit">{contacts.telephone}</span>
                <span className={AIDE}>Coordination du 115 · 24 h/24, 7 j/7 · urgence du moment</span>
              </span>
            </a>
            <p className="flex items-center gap-3 rounded-2xl bg-creme px-3.5 py-2.5">
              <Mail className="h-5 w-5 flex-shrink-0 text-nuit" aria-hidden />
              <span className="min-w-0">
                <span className="block break-all text-[15px] font-bold text-nuit">{contacts.email}</span>
                <span className={AIDE}>Coordination des Acteurs de la Veille Sociale (CAVS) · du lundi au vendredi, heures de bureau</span>
              </span>
            </p>
            <p className={AIDE}>Réservées aux équipes : merci de ne pas les diffuser.</p>
          </div>
        ) : etatCode === "inactif" ? (
          <p className={AIDE}>
            Ces coordonnées sont réservées aux équipes de maraude, avec le code d’équipe, qui n’est pas encore activé sur l’application. Vous pouvez déjà
            préparer et copier votre signalement.
          </p>
        ) : (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void ouvrir(code);
            }}
          >
            <p className={AIDE}>Réservées aux équipes de maraude : entrez votre code d’équipe pour les voir et envoyer le signalement par e-mail.</p>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                type="password"
                autoComplete="off"
                placeholder="Code d’équipe"
                aria-label="Code d’équipe"
                className={`${CHAMP} h-12 py-0`}
              />
              <button
                type="submit"
                disabled={etatCode === "verification"}
                className="flex h-12 flex-shrink-0 items-center gap-1.5 rounded-2xl bg-nuit px-4 text-[15px] font-bold text-white disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" aria-hidden />
                Ouvrir
              </button>
            </div>
            {messageCode && etatCode === "faux" && <p className="text-[14px] font-semibold text-coeur-fonce">{messageCode}</p>}
          </form>
        )}
      </section>

      {/* ── Le signalement écrit ─────────────────────────────── */}
      <section aria-labelledby="titre-signalement" className="flex flex-col gap-4">
        <div className="px-1">
          <h2 id="titre-signalement" className="font-display text-[19px] font-extrabold text-nuit">
            Préparer le signalement écrit
          </h2>
          <p className={AIDE}>Rien n’est envoyé ni gardé par l’application : le texte part de votre messagerie.</p>
        </div>

        <div className="flex flex-col gap-2">
          <p className={ETIQUETTE}>La personne est-elle d’accord ?</p>
          <div role="radiogroup" aria-label="Accord de la personne" className="grid grid-cols-3 gap-2">
            {choixAccord("oui", "Oui")}
            {choixAccord("non", "Non")}
            {choixAccord("pas-demande", "Pas pu demander")}
          </div>
          {accord === "non" && (
            <p className={AIDE}>Respectez son choix. Signalez quand même si la situation est très dégradée ou inquiétante, en le précisant.</p>
          )}
        </div>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 font-display text-[16px] font-extrabold text-nuit">Où et quand</legend>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Lieu précis</span>
            <input value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Adresse, angle de rues, repère…" className={CHAMP} />
          </label>
          <div className="sans-barre -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {LIEUX_CLES.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLieu(l.nom)}
                className="flex-shrink-0 rounded-full border border-sable-fonce bg-papier px-3 py-1.5 text-[13.5px] font-semibold text-encre hover:border-or"
              >
                {l.court}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1.5">
              <span className={ETIQUETTE}>Arrondissement</span>
              <select value={arrondissement} onChange={(e) => setArrondissement(e.target.value)} className={`${CHAMP} h-[50px] py-0`}>
                <option value="">—</option>
                {ARRONDISSEMENTS.map((a) => (
                  <option key={a} value={a}>
                    {a === "Autre" ? a : `Paris ${a}`}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={ETIQUETTE}>Date et heure</span>
              <input type="datetime-local" value={quand} onChange={(e) => setQuand(e.target.value)} className={`${CHAMP} h-[50px] py-0`} />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Description du lieu</span>
            <input
              value={descriptionLieu}
              onChange={(e) => setDescriptionLieu(e.target.value)}
              placeholder="Sous un porche, sur un banc, près de la sortie de métro…"
              className={CHAMP}
            />
          </label>
        </fieldset>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 font-display text-[16px] font-extrabold text-nuit">La personne</legend>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Description physique détaillée</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Taille, cheveux, vêtements, affaires, animal…"
              className={CHAMP}
            />
          </label>
          <p className={AIDE}>Ce que vous savez de son identité (seulement si elle vous l’a dit) :</p>
          <div className="grid grid-cols-2 gap-2">
            <input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Prénom" aria-label="Prénom" className={CHAMP} />
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" aria-label="Nom" className={CHAMP} />
            <select value={sexe} onChange={(e) => setSexe(e.target.value)} aria-label="Sexe" className={`${CHAMP} h-[50px] py-0`}>
              <option value="">Sexe —</option>
              <option>Femme</option>
              <option>Homme</option>
              <option>Autre ou ne sait pas</option>
            </select>
            <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="Âge ou date de naissance" aria-label="Âge ou date de naissance" className={CHAMP} />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Ses habitudes, pour la retrouver</span>
            <input
              value={habitudes}
              onChange={(e) => setHabitudes(e.target.value)}
              placeholder="Là chaque soir après 21 h, dort ici depuis 2 semaines…"
              className={CHAMP}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Déjà suivie par une maraude ou un service ?</span>
            <input value={suivie} onChange={(e) => setSuivie(e.target.value)} placeholder="Laquelle, ou « non », ou « ne sait pas »" className={CHAMP} />
          </label>
        </fieldset>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 font-display text-[16px] font-extrabold text-nuit">Ce qui vous inquiète</legend>
          <div className="flex flex-col gap-1.5">
            {VULNERABILITES.map((v) => {
              const actif = vulnerabilites.includes(v);
              return (
                <button
                  key={v}
                  type="button"
                  role="checkbox"
                  aria-checked={actif}
                  onClick={() => basculer(v)}
                  className={`flex min-h-11 items-center gap-2.5 rounded-2xl border-[1.5px] px-3.5 py-2 text-left text-[15px] font-semibold leading-snug transition-colors ${
                    actif ? "border-nuit bg-nuit-pale/40 text-nuit" : "border-sable-fonce bg-papier text-encre"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border-2 ${actif ? "border-nuit bg-nuit text-white" : "border-sable-fonce"}`}
                    aria-hidden
                  >
                    {actif && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  {v}
                </button>
              );
            })}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className={ETIQUETTE}>Ce qu’elle demande, son état de santé, ce que vous avez vu</span>
            <textarea value={demandes} onChange={(e) => setDemandes(e.target.value)} rows={3} className={CHAMP} />
          </label>
        </fieldset>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 font-display text-[16px] font-extrabold text-nuit">Vous</legend>
          <div className="grid grid-cols-2 gap-2">
            <input value={auteur} onChange={(e) => setAuteur(e.target.value)} placeholder="Votre nom" aria-label="Votre nom" className={CHAMP} />
            <input value={structure} onChange={(e) => setStructure(e.target.value)} placeholder="Maraude, structure" aria-label="Maraude ou structure" className={CHAMP} />
          </div>
          <input
            value={rappel}
            onChange={(e) => setRappel(e.target.value)}
            placeholder="Téléphone ou e-mail pour vous recontacter"
            aria-label="Pour vous recontacter"
            className={CHAMP}
          />
        </fieldset>

        <details className="rounded-[18px] border border-sable bg-papier px-3.5 py-3">
          <summary className="cursor-pointer text-[15px] font-bold text-nuit">Voir le texte de l’e-mail</summary>
          <p className="mt-2 text-[14px] font-bold text-encre">{sujet}</p>
          <pre className="mt-1 whitespace-pre-wrap font-sans text-[14px] leading-snug text-encre">{texte}</pre>
        </details>

        <div className="flex flex-col gap-2">
          {erreur && (
            <p role="alert" className="rounded-xl bg-coeur-pale px-3.5 py-2.5 text-[14.5px] font-semibold text-coeur-fonce">
              {erreur}
            </p>
          )}
          {lienMail ? (
            <a
              href={lienMail}
              onClick={(e) => {
                if (!verifier()) e.preventDefault();
              }}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-or font-display text-[17px] font-extrabold text-nuit hover:bg-or-vif"
            >
              <Mail className="h-5 w-5" aria-hidden />
              Préparer l’e-mail au Samu social
            </a>
          ) : (
            <p className={AIDE}>Avec le code d’équipe, le bouton ouvre votre messagerie avec l’e-mail déjà rempli.</p>
          )}
          <button
            type="button"
            onClick={() => void copier()}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-nuit bg-papier text-[15.5px] font-bold text-nuit hover:bg-creme"
          >
            {copie ? <Check className="h-5 w-5" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />}
            {copie ? "Texte copié" : "Copier le texte du signalement"}
          </button>
        </div>
      </section>
    </div>
  );
}
