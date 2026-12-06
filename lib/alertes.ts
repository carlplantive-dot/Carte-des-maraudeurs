import "server-only";
import { MOTIFS_CORRECTION } from "@/data/corrections";
import { DUREE_VISIBILITE_BESOIN_JOURS, POUR_QUI, STATUTS_BESOIN, TYPES_BESOIN, concernePersonne } from "@/data/besoins";
import { signer } from "@/lib/api";
import { COLLECTIONS, store } from "@/lib/store";
import { instantParis } from "@/lib/time";
import { AbonneAlertes, Besoin, Correction } from "@/types/communaute";

/**
 * Alertes par e-mail : les signalements de personnes partent vers les maraudes
 * qui sortent le jour même, et les erreurs signalées sur une fiche vers l'équipe.
 *
 * Deux services possibles, au choix (variables d'environnement) :
 *  - Brevo : BREVO_API_KEY (l'expéditeur doit être vérifié dans Brevo) ;
 *  - Resend : RESEND_API_KEY (le domaine de l'expéditeur doit être vérifié).
 * ALERTES_EXPEDITEUR donne l'adresse d'envoi, EMAIL_EQUIPE l'adresse de l'équipe.
 * Sans clé, rien n'est envoyé : les signalements restent dans l'espace des maraudes.
 */

export const URL_DU_SITE =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export function alertesActives(): boolean {
  return !!((process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) && process.env.ALERTES_EXPEDITEUR);
}

interface Courriel {
  a: string[];
  sujet: string;
  html: string;
  texte: string;
}

/** Un refus du service d'envoi (clé, expéditeur non validé…) est noté dans les journaux. */
async function verifier(service: string, reponses: Response[]): Promise<boolean> {
  const refus = reponses.find((r) => !r.ok);
  if (refus) console.error(`[alertes] ${service} : ${refus.status} ${(await refus.text().catch(() => "")).slice(0, 300)}`);
  return !refus;
}

async function envoyer({ a, sujet, html, texte }: Courriel): Promise<boolean> {
  const expediteur = process.env.ALERTES_EXPEDITEUR;
  if (!expediteur || a.length === 0) return false;
  const nom = "Veille Paris Centre";
  try {
    if (process.env.BREVO_API_KEY) {
      // Un envoi par destinataire : personne ne voit l'adresse des autres.
      const res = await Promise.all(
        a.map((email) =>
          fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json", accept: "application/json" },
            body: JSON.stringify({ sender: { name: nom, email: expediteur }, to: [{ email }], subject: sujet, htmlContent: html, textContent: texte }),
          })
        )
      );
      return await verifier("Brevo", res);
    }
    if (process.env.RESEND_API_KEY) {
      const res = await Promise.all(
        a.map((email) =>
          fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ from: `${nom} <${expediteur}>`, to: [email], subject: sujet, html, text: texte }),
          })
        )
      );
      return await verifier("Resend", res);
    }
  } catch (err) {
    console.error("[alertes]", err);
  }
  return false;
}

const echapper = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function lienDesabonnement(a: AbonneAlertes) {
  return `${URL_DU_SITE}/api/alertes/desabonner?id=${encodeURIComponent(a.id)}&cle=${signer(a.id)}`;
}

/** Les maraudes qui sortent aujourd'hui ; à défaut, toutes celles qui sont inscrites. */
async function abonnesDuJour(): Promise<{ abonnes: AbonneAlertes[]; duJour: boolean }> {
  const tous = await store.lister<AbonneAlertes>(COLLECTIONS.abonnesAlertes, 500);
  const jour = instantParis().jour;
  const duJour = tous.filter((a) => a.jours.includes(jour));
  return duJour.length > 0 ? { abonnes: duJour, duJour: true } : { abonnes: tous, duJour: false };
}

function blocBesoin(b: Besoin) {
  const types = b.types.map((t) => TYPES_BESOIN[t].libelle).join(", ");
  const plan = b.lat !== undefined && b.lng !== undefined ? `https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=18/${b.lat}/${b.lng}` : null;
  const lignes = [
    `${types} · ${b.urgence === "aujourdhui" ? "aujourd’hui" : "cette semaine"} · ${STATUTS_BESOIN[b.statut].libelle.toLowerCase()}`,
    `Où : ${b.lieu}`,
    b.personnes ? `${b.personnes} personne${b.personnes > 1 ? "s" : ""}` : null,
    b.description,
    `${POUR_QUI[b.pourQui].libelle}${b.contactPrive ? ` · pour rappeler la personne qui signale : ${b.contactPrive}` : ""}`,
  ].filter(Boolean) as string[];
  return {
    texte: [...lignes, plan ? `Plan : ${plan}` : null].filter(Boolean).join("\n"),
    html: `<div style="border:1px solid #E8DCC8;border-radius:12px;padding:12px 16px;margin:0 0 12px">${lignes
      .map((l, i) => `<p style="margin:${i === 0 ? "0" : "6px"} 0 0;${i === 0 ? "font-weight:bold" : ""}">${echapper(l).replace(/\n/g, "<br>")}</p>`)
      .join("")}${plan ? `<p style="margin:6px 0 0"><a href="${plan}">Voir sur un plan</a> (à ~100 m près)</p>` : ""}</div>`,
  };
}

function gabarit(titre: string, corps: string, pied: string) {
  return `<div style="font-family:Arial,sans-serif;color:#2E2522;max-width:560px">
<h2 style="font-size:18px;margin:0 0 12px">${titre}</h2>${corps}
<p style="margin:16px 0 0"><a href="${URL_DU_SITE}/espace-maraudes" style="color:#C8232C;font-weight:bold">Ouvrir l’espace des maraudes</a> pour dire qui s’en occupe.</p>
<p style="margin:16px 0 0;font-size:12px;color:#7A6B63">${pied}</p></div>`;
}

/** Un nouveau signalement de personne : prévenir tout de suite les maraudes du jour. */
export async function alerterNouveauBesoin(b: Besoin) {
  if (!alertesActives() || !concernePersonne(b)) return;
  const { abonnes } = await abonnesDuJour();
  const bloc = blocBesoin(b);
  await Promise.all(
    abonnes.map((a) =>
      envoyer({
        a: [a.email],
        sujet: `Signalement : ${b.types.map((t) => TYPES_BESOIN[t].libelle.toLowerCase()).join(", ")} · ${b.lieu}`.slice(0, 140),
        texte: `Un nouveau signalement dans le quartier.\n\n${bloc.texte}\n\nPour dire qui s’en occupe : ${URL_DU_SITE}/espace-maraudes\n\nNe plus recevoir ces messages : ${lienDesabonnement(a)}`,
        html: gabarit(
          "Un nouveau signalement dans le quartier",
          bloc.html,
          `Vous recevez ce message car « ${echapper(a.nom)} » est inscrite aux alertes de Veille Paris Centre. <a href="${lienDesabonnement(a)}">Ne plus les recevoir</a>.`
        ),
      })
    )
  );
}

/** Le récapitulatif de fin d'après-midi : ce qui attend encore, pour les maraudes du soir. */
export async function envoyerRecapitulatif(): Promise<{ envoyes: number; enAttente: number }> {
  const limite = Date.now() - DUREE_VISIBILITE_BESOIN_JOURS * 86_400_000;
  const besoins = (await store.lister<Besoin>(COLLECTIONS.besoins, 300)).filter(
    (b) => concernePersonne(b) && !b.masque && b.statut !== "resolu" && Date.parse(b.creeLe) >= limite
  );
  if (!alertesActives() || besoins.length === 0) return { envoyes: 0, enAttente: besoins.length };
  const { abonnes } = await abonnesDuJour();
  const blocs = besoins.map(blocBesoin);
  const titre = `${besoins.length} signalement${besoins.length > 1 ? "s" : ""} à suivre ce soir`;
  await Promise.all(
    abonnes.map((a) =>
      envoyer({
        a: [a.email],
        sujet: `Veille Paris Centre · ${titre}`,
        texte: `${titre}.\n\n${blocs.map((b) => b.texte).join("\n\n")}\n\nPour dire qui s’en occupe : ${URL_DU_SITE}/espace-maraudes\n\nNe plus recevoir ces messages : ${lienDesabonnement(a)}`,
        html: gabarit(
          titre,
          blocs.map((b) => b.html).join(""),
          `Vous recevez ce message car « ${echapper(a.nom)} » est inscrite aux alertes de Veille Paris Centre. <a href="${lienDesabonnement(a)}">Ne plus les recevoir</a>.`
        ),
      })
    )
  );
  return { envoyes: abonnes.length, enAttente: besoins.length };
}

/** Une erreur signalée sur une fiche : prévenir l'équipe. */
export async function alerterCorrection(c: Correction) {
  const equipe = process.env.EMAIL_EQUIPE;
  if (!alertesActives() || !equipe) return;
  const lien = `${URL_DU_SITE}/action/${c.actionId}`;
  const lignes = [`Fiche : ${c.fiche}`, `Ce qui ne va pas : ${MOTIFS_CORRECTION[c.motif]}`, c.message ? `Précision : ${c.message}` : null, c.contactPrive ? `Contact : ${c.contactPrive}` : null].filter(
    Boolean
  ) as string[];
  await envoyer({
    a: equipe.split(",").map((e) => e.trim()).filter(Boolean),
    sujet: `Erreur signalée : ${c.fiche}`.slice(0, 140),
    texte: `${lignes.join("\n")}\n\nLa fiche : ${lien}\nÀ traiter dans l’espace de modération : ${URL_DU_SITE}/admin`,
    html: `<div style="font-family:Arial,sans-serif;color:#2E2522">${lignes.map((l) => `<p style="margin:0 0 6px">${echapper(l)}</p>`).join("")}<p><a href="${lien}">Voir la fiche</a> · <a href="${URL_DU_SITE}/admin">Espace de modération</a></p></div>`,
  });
}
