# Veille Paris Centre

> « De Châtelet à Notre-Dame, veillons ensemble sur ceux qui vivent dans nos rues. »

**Veille Paris Centre** est l'application des maraudeurs du cœur de Paris
(Châtelet, Les Halles, Beaubourg, le Marais, l'Hôtel de Ville, les îles). Elle
répond à deux besoins : **trouver une aide** pour orienter une personne, et
**coordonner les maraudes** du quartier.

Elle est tirée de *Cœur de Paris*, qui reste en ligne telle quelle sur sa propre
branche (`claude/admiring-meitner-9leyyi`). Les deux applis partagent le fil de
coordination quand elles utilisent la même base Redis.

## Ce que propose l'application

| Page | Rôle |
| --- | --- |
| `/` | Accueil : la formule, « Trouver une aide », « Programme des maraudes », les numéros d'urgence et les maraudes du jour. |
| `/aide` | « Trouver une aide » : deux questions (le besoin, le moment), puis la liste filtrée et la carte. |
| `/carte` | La liste et la carte : recherche, familles, besoins, moment, « autour de moi ». Paramètres d'adresse : `aide=repas,douche`, `quand=aujourdhui`, `jour=Lundi`, `couche=maraude`, `q=…`, `vue=liste\|carte`. |
| `/programme` | Le programme des maraudes sur 7 jours, jour par jour, avec ce qui est en cours. |
| `/coordination` | La coordination des maraudes : « Ce soir » (zones couvertes, équipes, repas, à suivre) et « Fil » (messages des maraudeurs). |
| `/coordination/contacts` | Les contacts publics des maraudeurs du fil. |
| `/contacts` | Les numéros d'urgence et l'annuaire des organismes à contacter. |
| `/action/[id]` | La fiche détaillée d'une action solidaire, avec sa date de vérification et « Signaler une erreur ». |
| `/charte` | Les règles de la coordination et la politique de données. |
| `/admin` | La modération (accès par code). |

Les anciennes adresses de Cœur de Paris (`/horaires`, `/echanges`, `/signaler`…)
sont redirigées dans `next.config.ts`.

L'application s'installe sur téléphone (PWA) et garde les pages essentielles
(programme, contacts, aide, urgences) consultables hors connexion.

## Démarrer en local

```bash
npm install
cp .env.local.example .env.local   # puis renseigner ADMIN_TOKEN
npm run dev
```

Le site est alors sur <http://localhost:3000>. Sans base Redis, les contributions
(messages, besoins, intentions…) sont enregistrées dans le dossier `.data/`
(ignoré par git).

Vérifications avant de publier :

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `ADMIN_TOKEN` | Code d'accès à `/admin`. Sans lui, la modération est désactivée. Choisir une longue phrase secrète. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Base Upstash Redis qui conserve les contributions (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` sont aussi acceptés). **Indispensable en production.** |
| `CDP_DATA_DIR` | Facultatif : dossier du stockage local sans Redis (par défaut `.data/`). |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique du site, pour les aperçus de partage (sur Vercel, l'adresse de production est déduite automatiquement). |
| `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_GID` | Facultatif : un Google Sheet public comme source vivante des actions solidaires (colonnes documentées dans `lib/fetchMaraudes.ts`). À défaut, les données de `data/maraudes.ts` sont utilisées. |

### Mise en ligne sur Vercel

Veille Paris Centre est publiée par le projet Vercel **veille-paris-centre**
(<https://veille-paris-centre.vercel.app>), relié à ce dépôt. Sa branche de
production (*Settings → Environments → Production → Branch Tracking*) est
`claude/project-thread-lqycea` : chaque envoi sur cette branche met l'appli à jour.
Cœur de Paris (projet *coeur-de-paris*, branche `claude/admiring-meitner-9leyyi`)
et l'ancien site (projet *carte-des-maraudeurs*, branche `main`) ne sont pas
touchés : ne jamais fusionner cette branche dans les leurs.

Pour partager la coordination avec Cœur de Paris, le projet reprend les mêmes
variables Redis et le même `ADMIN_TOKEN`. Les variables d'e-mail restent sur
Cœur de Paris seulement, pour que le récapitulatif du soir ne parte pas deux fois.

Pour (re)créer un tel projet :

1. *Add New… → Project*, importer le dépôt et nommer le projet.
2. *Settings → Environments → Production → Branch Tracking* : indiquer la branche à publier.
3. *Storage* : créer une base *Upstash for Redis* et la relier au projet (les variables `KV_REST_API_*` sont ajoutées automatiquement ; garder le préfixe proposé).
4. Ajouter `ADMIN_TOKEN` et `CODE_MARAUDES` dans les variables de l'environnement *Production* (*Settings → Environments → Production*).
   Pour les alertes par e-mail, ajouter aussi `BREVO_API_KEY` (ou `RESEND_API_KEY`), `ALERTES_EXPEDITEUR`,
   `EMAIL_EQUIPE` et `CRON_SECRET` (voir `.env.local.example`).
5. Envoyer une modification sur la branche (ou redéployer) pour publier.

Sans Redis, le site fonctionne en **mode démonstration** : les contributions sont
gardées dans un dossier temporaire et disparaissent au redémarrage du serveur. Un
bandeau le signale sur les pages concernées.

## Ce qu'il faut personnaliser

- **Le Noël des sans-abris** — `data/noel.ts` : date (24 décembre par défaut),
  horaires, lieu, programme de la journée, liste des dons utiles. Le compte à
  rebours et la mise en avant sur l'accueil (en novembre et jusqu'au 24 décembre)
  se calculent tout seuls.
- **Les commerces** — `data/commerces.ts` contient des **fiches d'exemple**
  (signalées comme telles sur le site) à remplacer par de vrais partenaires. Les
  commerces qui s'inscrivent via `/commerces` apparaissent après validation dans
  `/admin`.
- **Les paroisses** — `data/paroisses.ts` : présentation, coordonnées, et
  rattachement aux actions (par nom d'association ou identifiant d'action).
- **Les actions solidaires** — `data/maraudes.ts` (ou le Google Sheet). Seules les
  actions situées dans la zone du cœur de Paris sont affichées (`lib/zone.ts` :
  1,6 km autour de la place du Châtelet, Paris Centre et arrondissements
  limitrophes).
- **Les lieux d'accueil clés** — `data/lieuxCles.ts` : les fiches détaillées
  relevées sur Soliguide (public, accès, horaires jour par jour, services, alertes
  de fermeture). Elles sont toujours affichées, même avec le Google Sheet, et
  remplacent les anciennes fiches du même lieu (`FICHES_REMPLACEES`). Elles passent en tête de la liste. Les
  coordonnées y sont placées à la main.
- **Les filtres de la carte** — familles de lieux dans `components/carte/lieux.ts`
  (lieux d'accueil, maraudes, paroisses, commerces, besoins signalés) et besoins
  dans `lib/aides.ts` (écoute, manger, douche, vêtements, démarches, santé,
  addictions, dormir, internet), déduits des services déclarés ou du texte des fiches.
- **Les canaux d'échange** — `data/canaux.ts` (titres, descriptions, message d'accueil épinglé, profil proposé par défaut).
- **Les événements** — `data/evenements.ts` : le Noël revient chaque année ; ajouter les autres rendez-vous dans `AUTRES_EVENEMENTS`.
- **Le menu** — `components/layout/sections.ts` : `MENU_PRINCIPAL` (ordinateur : Trouver une aide, Horaires, Échanges, Événements, puis « Tout voir ») et `SECTIONS` (le menu « Tout voir », commun au téléphone et à l'ordinateur).
- **Les numéros d'urgence et ressources** — `data/urgences.ts`.
- **Le logo et les icônes** — le logo est dessiné en SVG dans
  `components/brand/Logo.tsx` ; après une modification, régénérer les icônes :

  ```bash
  node scripts/generate-icons.mjs
  ```

- **L'image de partage** — l'aperçu affiché quand on envoie un lien du site
  (WhatsApp, SMS, réseaux sociaux) est `app/opengraph-image.png` (1200 × 630).
  Pour la régénérer après un changement de logo ou de formule :

  ```bash
  node scripts/generate-og-image.mjs
  ```

## Modération et protection des personnes

- On ne publie jamais le nom, la photo ou une information de santé d'une personne
  accompagnée : la charte (`/charte`) le pose, et chaque formulaire de publication
  le rappelle.
- Les coordonnées laissées dans les formulaires (signalements, commerces, Noël,
  erreurs sur les fiches) ne sont **jamais publiques** : seule l'équipe de
  modération les voit (et les maraudes, pour le contact d'un signalement).
- Un signalement qui concerne une personne n'est **jamais public** : ni son lieu,
  ni sa position. Il arrive dans `/espace-maraudes` (code partagé entre les
  maraudes) et, si les alertes sont branchées, par e-mail aux maraudes qui sortent
  ce jour-là, avec un récapitulatif vers 17 h (`/api/alertes/recap`, tâche
  planifiée dans `vercel.json`). Le public voit seulement combien sont en attente.
- Chaque fiche dit quand elle a été vérifiée (ou qu'elle ne l'est pas encore) et
  propose « Signaler une erreur » ; les remarques arrivent dans l'onglet « Erreurs
  sur les fiches » de `/admin`, et par e-mail à `EMAIL_EQUIPE` si les alertes sont
  branchées.
- Les positions partagées sont arrondies (≈ 100 m) ; les intentions de prière
  « confidentielles » ne sont lues que par l'équipe.
- Un contenu signalé 3 fois est masqué automatiquement en attendant la
  modération ; les envois sont limités par visiteur (empreinte salée de l'adresse
  IP, jamais stockée en clair) et un piège anti-robots protège chaque formulaire.
- Les besoins signalés restent visibles 7 jours (dans le fil public pour les structures, dans l'espace des maraudes pour les personnes).
- Dans `/admin` : masquer, rétablir, supprimer, valider les commerces, publier un
  message au nom de l'équipe, exporter les inscriptions au Noël (CSV).

## Technique

Next.js 16 (App Router), React 19, Tailwind CSS 4, Leaflet + markercluster
(fond de carte © contributeurs OpenStreetMap), icônes Lucide, polices Fraunces et
Source Sans 3. Les données des actions solidaires proviennent du diocèse de Paris
et des associations.

```
app/              pages et routes d'API (app/api/*)
components/       interface (carte, communauté, Noël, mise en page…)
data/             contenus éditables (Noël, paroisses, commerces, canaux…)
lib/              règles métier, stockage, horaires, zone du cœur de Paris
public/           icônes, logo du Noël des sans-abris, service worker
scripts/          génération des icônes
```
