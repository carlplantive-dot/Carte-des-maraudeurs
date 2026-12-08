import "server-only";
import { promises as fs } from "fs";
import path from "path";

/**
 * Stockage des contenus de la communauté (messages, besoins, intentions…).
 *
 * Deux moteurs :
 *  - Redis via l'API REST d'Upstash (Vercel KV / Upstash Redis) si les variables
 *    KV_REST_API_URL + KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL +
 *    UPSTASH_REDIS_REST_TOKEN) sont définies — recommandé en production ;
 *  - un fichier JSON local sinon (développement, auto-hébergement).
 *    Sur Vercel sans Redis, le fichier vit dans /tmp et n'est PAS durable :
 *    le site l'indique alors comme « mode démonstration ».
 */

export interface ElementStocke {
  id: string;
  creeLe: string;
}

interface Moteur {
  nom: "redis" | "fichier";
  persistant: boolean;
  lister(col: string, limite: number): Promise<unknown[]>;
  lire(col: string, id: string): Promise<unknown | null>;
  ecrire(col: string, item: ElementStocke, nouveau: boolean, max: number): Promise<void>;
  supprimer(col: string, id: string): Promise<void>;
  incrementerChamp(col: string, champ: string, id: string, pas: number): Promise<number>;
  lireChamps(col: string, champ: string, ids: string[]): Promise<Record<string, number>>;
  compter(cle: string, ttlSecondes: number): Promise<number>;
  version(col: string): Promise<number>;
}

// ── Redis (API REST Upstash) ────────────────────────────────────────────────

type Commande = (string | number)[];

function moteurRedis(url: string, jeton: string): Moteur {
  const base = url.replace(/\/$/, "");
  const entetes = { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" };
  const P = "cdp";

  async function commande<T>(cmd: Commande): Promise<T> {
    const res = await fetch(base, { method: "POST", headers: entetes, body: JSON.stringify(cmd), cache: "no-store" });
    const json = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || json.error) throw new Error(`Redis : ${json.error ?? res.status}`);
    return json.result as T;
  }

  async function pipeline(cmds: Commande[]): Promise<unknown[]> {
    const res = await fetch(`${base}/pipeline`, { method: "POST", headers: entetes, body: JSON.stringify(cmds), cache: "no-store" });
    const json = (await res.json()) as { result?: unknown; error?: string }[];
    if (!res.ok || !Array.isArray(json)) throw new Error(`Redis : pipeline ${res.status}`);
    const erreur = json.find((r) => r.error);
    if (erreur) throw new Error(`Redis : ${erreur.error}`);
    return json.map((r) => r.result);
  }

  const cleItems = (col: string) => `${P}:items:${col}`;
  const cleIndex = (col: string) => `${P}:index:${col}`;
  const cleVersion = (col: string) => `${P}:version:${col}`;
  const cleChamp = (col: string, champ: string) => `${P}:champ:${col}:${champ}`;

  return {
    nom: "redis",
    persistant: true,
    async lister(col, limite) {
      const ids = await commande<string[]>(["ZREVRANGE", cleIndex(col), 0, limite - 1]);
      if (!ids?.length) return [];
      const valeurs = await commande<(string | null)[]>(["HMGET", cleItems(col), ...ids]);
      return valeurs.flatMap((v) => (v ? [JSON.parse(v)] : []));
    },
    async lire(col, id) {
      const v = await commande<string | null>(["HGET", cleItems(col), id]);
      return v ? JSON.parse(v) : null;
    },
    async ecrire(col, item, nouveau, max) {
      const cmds: Commande[] = [
        ["HSET", cleItems(col), item.id, JSON.stringify(item)],
        ["INCR", cleVersion(col)],
      ];
      if (nouveau) cmds.push(["ZADD", cleIndex(col), Date.parse(item.creeLe) || Date.now(), item.id], ["ZCARD", cleIndex(col)]);
      const resultats = await pipeline(cmds);
      const total = nouveau ? Number(resultats[3]) : 0;
      if (total > max) {
        // On ne garde que les `max` éléments les plus récents.
        const anciens = await commande<string[]>(["ZRANGE", cleIndex(col), 0, total - max - 1]);
        if (anciens.length) {
          await pipeline([
            ["HDEL", cleItems(col), ...anciens],
            ["ZREM", cleIndex(col), ...anciens],
          ]);
        }
      }
    },
    async supprimer(col, id) {
      await pipeline([
        ["HDEL", cleItems(col), id],
        ["ZREM", cleIndex(col), id],
        ["INCR", cleVersion(col)],
      ]);
    },
    async incrementerChamp(col, champ, id, pas) {
      const [valeur] = await pipeline([
        ["HINCRBY", cleChamp(col, champ), id, pas],
        ["INCR", cleVersion(col)],
      ]);
      return Number(valeur);
    },
    async lireChamps(col, champ, ids) {
      if (!ids.length) return {};
      const valeurs = await commande<(string | null)[]>(["HMGET", cleChamp(col, champ), ...ids]);
      return Object.fromEntries(ids.map((id, i) => [id, Number(valeurs[i] ?? 0)]));
    },
    async compter(cle, ttlSecondes) {
      const n = await commande<number>(["INCR", `${P}:compteur:${cle}`]);
      if (n === 1) await commande(["EXPIRE", `${P}:compteur:${cle}`, ttlSecondes]);
      return n;
    },
    async version(col) {
      return Number((await commande<string | null>(["GET", cleVersion(col)])) ?? 0);
    },
  };
}

// ── Fichier JSON local ──────────────────────────────────────────────────────

interface Donnees {
  collections: Record<string, ElementStocke[]>;
  champs: Record<string, Record<string, number>>;
  compteurs: Record<string, { n: number; expire: number }>;
  versions: Record<string, number>;
}

function moteurFichier(fichier: string, persistant: boolean): Moteur {
  let donnees: Donnees | null = null;
  let chargement: Promise<Donnees> | null = null;
  let ecriture: Promise<void> = Promise.resolve();

  async function charger(): Promise<Donnees> {
    if (donnees) return donnees;
    chargement ??= (async () => {
      try {
        const brut = JSON.parse(await fs.readFile(fichier, "utf8")) as Partial<Donnees>;
        donnees = { collections: {}, champs: {}, compteurs: {}, versions: {}, ...brut };
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
          console.warn(`[store] Lecture impossible de ${fichier}, on repart d'un stockage vide.`, err);
        }
        donnees = { collections: {}, champs: {}, compteurs: {}, versions: {} };
      }
      return donnees;
    })();
    return chargement;
  }

  function sauvegarder() {
    const instantane = JSON.stringify(donnees);
    ecriture = ecriture
      .then(async () => {
        await fs.mkdir(path.dirname(fichier), { recursive: true });
        const tmp = `${fichier}.${process.pid}.tmp`;
        await fs.writeFile(tmp, instantane, "utf8");
        await fs.rename(tmp, fichier);
      })
      .catch((err) => console.error("[store] Écriture impossible :", err));
    return ecriture;
  }

  const plusRecentDabord = (a: ElementStocke, b: ElementStocke) => (a.creeLe < b.creeLe ? 1 : a.creeLe > b.creeLe ? -1 : 0);

  return {
    nom: "fichier",
    persistant,
    async lister(col, limite) {
      const d = await charger();
      return [...(d.collections[col] ?? [])].sort(plusRecentDabord).slice(0, limite);
    },
    async lire(col, id) {
      const d = await charger();
      return d.collections[col]?.find((e) => e.id === id) ?? null;
    },
    async ecrire(col, item, nouveau, max) {
      const d = await charger();
      const liste = (d.collections[col] ??= []);
      const i = liste.findIndex((e) => e.id === item.id);
      if (i >= 0) liste[i] = item;
      else if (nouveau) liste.push(item);
      if (liste.length > max) {
        liste.sort(plusRecentDabord);
        const retires = liste.splice(max);
        for (const champ of Object.keys(d.champs)) {
          if (champ.startsWith(`${col}:`)) for (const r of retires) delete d.champs[champ][r.id];
        }
      }
      d.versions[col] = (d.versions[col] ?? 0) + 1;
      await sauvegarder();
    },
    async supprimer(col, id) {
      const d = await charger();
      d.collections[col] = (d.collections[col] ?? []).filter((e) => e.id !== id);
      d.versions[col] = (d.versions[col] ?? 0) + 1;
      await sauvegarder();
    },
    async incrementerChamp(col, champ, id, pas) {
      const d = await charger();
      const table = (d.champs[`${col}:${champ}`] ??= {});
      table[id] = (table[id] ?? 0) + pas;
      d.versions[col] = (d.versions[col] ?? 0) + 1;
      await sauvegarder();
      return table[id];
    },
    async lireChamps(col, champ, ids) {
      const d = await charger();
      const table = d.champs[`${col}:${champ}`] ?? {};
      return Object.fromEntries(ids.map((id) => [id, table[id] ?? 0]));
    },
    async compter(cle, ttlSecondes) {
      const d = await charger();
      const maintenant = Date.now();
      // Ménage des compteurs expirés
      for (const [k, v] of Object.entries(d.compteurs)) if (v.expire < maintenant) delete d.compteurs[k];
      const c = (d.compteurs[cle] ??= { n: 0, expire: maintenant + ttlSecondes * 1000 });
      c.n += 1;
      return c.n; // les compteurs anti-abus ne sont pas écrits sur disque à chaque requête
    },
    async version(col) {
      const d = await charger();
      return d.versions[col] ?? 0;
    },
  };
}

// ── Sélection du moteur ─────────────────────────────────────────────────────

function creerMoteur(): Moteur {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const jeton = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && jeton) return moteurRedis(url, jeton);

  const surVercel = Boolean(process.env.VERCEL);
  const dossier = process.env.CDP_DATA_DIR ?? (surVercel ? "/tmp/coeur-de-paris" : path.join(process.cwd(), ".data"));
  return moteurFichier(path.join(dossier, "coeur-de-paris.json"), !surVercel || Boolean(process.env.CDP_DATA_DIR));
}

const globalPourStore = globalThis as unknown as { __moteurCdp?: Moteur };
const moteur: Moteur = (globalPourStore.__moteurCdp ??= creerMoteur());

// ── API typée ───────────────────────────────────────────────────────────────

export const store = {
  infos() {
    return { moteur: moteur.nom, persistant: moteur.persistant };
  },

  /** Les éléments les plus récents d'abord. */
  async lister<T extends ElementStocke>(col: string, limite = 200): Promise<T[]> {
    return (await moteur.lister(col, limite)) as T[];
  },

  async lire<T extends ElementStocke>(col: string, id: string): Promise<T | null> {
    return (await moteur.lire(col, id)) as T | null;
  },

  async ajouter<T extends ElementStocke>(col: string, item: T, max = 1000): Promise<T> {
    await moteur.ecrire(col, item, true, max);
    return item;
  },

  /** Lecture-modification-écriture d'un élément. Renvoie null s'il n'existe pas. */
  async modifier<T extends ElementStocke>(col: string, id: string, maj: (item: T) => T): Promise<T | null> {
    const actuel = (await moteur.lire(col, id)) as T | null;
    if (!actuel) return null;
    const suivant = maj({ ...actuel });
    await moteur.ecrire(col, suivant, false, Number.MAX_SAFE_INTEGER);
    return suivant;
  },

  async supprimer(col: string, id: string): Promise<void> {
    await moteur.supprimer(col, id);
  },

  /** Compteur atomique attaché à un élément (ex. nombre de prières). */
  async incrementerChamp(col: string, champ: string, id: string, pas = 1): Promise<number> {
    return moteur.incrementerChamp(col, champ, id, pas);
  },

  async lireChamps(col: string, champ: string, ids: string[]): Promise<Record<string, number>> {
    return moteur.lireChamps(col, champ, ids);
  },

  /** Incrémente un compteur qui expire au bout de `ttlSecondes` (limitation anti-abus). */
  async compter(cle: string, ttlSecondes: number): Promise<number> {
    return moteur.compter(cle, ttlSecondes);
  },

  /** Numéro de version d'une collection : change à chaque écriture. */
  async version(col: string): Promise<number> {
    return moteur.version(col);
  },
};

export const COLLECTIONS = {
  messages: (canal: string) => `messages:${canal}`,
  besoins: "besoins",
  intentions: "intentions",
  commerces: "commerces",
  noel: "noel",
  engagements: "engagements",
  corrections: "corrections",
  abonnesAlertes: "abonnes-alertes",
  maraudesInscrites: "maraudes-inscrites",
} as const;
