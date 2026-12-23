// Tâche 4.1 : synchronisation entre appareils.
// Chaque appareil garde sa propre base. Quand il « voit » le relais (un PC de la clinique
// avec CouchDB, ou plus tard un service en ligne), il lui envoie ses changements et reçoit
// ceux des autres. Sans réseau, on continue à travailler : tout repart dès que le réseau revient.
import PouchDB from 'pouchdb-browser'
import { dernierNumeroUtilise, ouvrirBase, remplacerBaseLocale, type Base } from './db/base'
import { idAppareil, remplirCarnets } from './db/carnets'
import { resoudreConflit, resoudreTousLesConflits } from './db/conflits'
import { signalerDoublons } from './db/doublons'
import type { Document, Patient } from './db/types'

export type CibleSynchro = 'relais' | 'enLigne'

export type ReglageCible = {
  adresse: string // ex. http://192.168.1.10:5984/medigest
  utilisateur: string
  motDePasse: string
  actif: boolean
}

export type ReglagesSynchro = Partial<Record<CibleSynchro, ReglageCible>>

export type EtatSynchro = {
  etat: 'arrete' | 'connexion' | 'a-jour' | 'envoi' | 'hors-ligne' | 'erreur'
  derniere?: string // date ISO de la dernière synchro réussie
  erreur?: string
}

export const NOMS_CIBLES: Record<CibleSynchro, string> = { relais: 'Relais Wi-Fi de la clinique', enLigne: 'Copie en ligne' }

const CLE = 'medigest-synchro'

export function lireReglages(): ReglagesSynchro {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}') as ReglagesSynchro
  } catch {
    return {}
  }
}

export function ecrireReglages(r: ReglagesSynchro) {
  localStorage.setItem(CLE, JSON.stringify(r))
}

/** Vérifie et nettoie une adresse saisie. Renvoie un message d'erreur ou null. */
export function verifierAdresse(adresse: string): string | null {
  let url: URL
  try {
    url = new URL(adresse.trim())
  } catch {
    return 'Adresse invalide. Exemple : http://192.168.1.10:5984/medigest'
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'L\'adresse doit commencer par http:// ou https://'
  if (url.pathname.length < 2) return 'Ajoute le nom de la base à la fin, par exemple /medigest'
  return null
}

/** Un réseau local (Wi-Fi de la clinique) : 192.168.x.x, 10.x.x.x, 172.16-31.x.x ou nom en .local */
export function estAdresseLocale(adresse: string): boolean {
  try {
    const h = new URL(adresse).hostname
    return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(h) || h.endsWith('.local') || h === 'localhost'
  } catch {
    return false
  }
}

/** La base distante. Pour un relais du Wi-Fi depuis le site en https, Chrome demande une fois
 *  la permission « Accès au réseau local » : on le lui signale avec targetAddressSpace. */
export function baseDistante(r: Pick<ReglageCible, 'adresse' | 'utilisateur' | 'motDePasse'>): PouchDB.Database<Document> {
  // 127.0.0.1 / localhost (le relais sur ce même PC) n'a pas besoin de la permission « réseau local ».
  const locale = estAdresseLocale(r.adresse) && !/^(127\.|localhost$)/.test(new URL(r.adresse.trim()).hostname)
  return new PouchDB<Document>(r.adresse.trim(), {
    auth: r.utilisateur ? { username: r.utilisateur, password: r.motDePasse } : undefined,
    skip_setup: true,
    fetch: (url: string | Request, opts?: RequestInit) =>
      PouchDB.fetch(url, locale ? ({ ...opts, targetAddressSpace: 'local' } as RequestInit) : opts),
  } as PouchDB.Configuration.RemoteDatabaseConfiguration)
}

/** Message simple à partir d'une erreur réseau ou CouchDB. */
export function expliquerErreur(e: unknown): string {
  const err = e as { status?: number; name?: string; message?: string }
  if (err?.status === 401 || err?.name === 'unauthorized') return 'Nom d\'utilisateur ou mot de passe incorrect.'
  if (err?.status === 404 || err?.name === 'not_found') return 'La base n\'existe pas sur le relais. Vérifie le nom à la fin de l\'adresse.'
  if (err?.status === 403) return 'Accès refusé par le relais.'
  return 'Relais injoignable. Vérifie que le PC relais est allumé et que cet appareil est sur le même Wi-Fi.'
}

/** Essaie de joindre la base distante. Renvoie le nombre de fiches qu'elle contient. */
export async function testerConnexion(r: ReglageCible): Promise<{ ok: true; fiches: number } | { ok: false; erreur: string }> {
  try {
    const info = await baseDistante(r).info()
    return { ok: true, fiches: info.doc_count }
  } catch (e) {
    return { ok: false, erreur: expliquerErreur(e) }
  }
}

// ---------- Synchro en continu ----------

const etats: Record<CibleSynchro, EtatSynchro> = { relais: { etat: 'arrete' }, enLigne: { etat: 'arrete' } }
const encours: Partial<Record<CibleSynchro, PouchDB.Replication.Sync<Document>>> = {}
const ecouteurs = new Set<() => void>()

export const lireEtats = () => etats
export function ecouterEtats(f: () => void) {
  ecouteurs.add(f)
  return () => {
    ecouteurs.delete(f)
  }
}
function changerEtat(c: CibleSynchro, e: Partial<EtatSynchro>) {
  etats[c] = { ...etats[c], ...e }
  ecouteurs.forEach((f) => f())
}

/**
 * Relie deux bases en continu. À chaque échange : règle les conflits, signale les patients
 * enregistrés deux fois. Quand tout est à jour : réserve des carnets de numéros si `reserver`
 * (c'est le relais qui garantit qu'un carnet n'est donné qu'à un seul poste).
 * Utilisé par l'app et par les tests.
 */
export function relier(
  locale: Base,
  distante: PouchDB.Database<Document>,
  surEtat: (e: Partial<EtatSynchro>) => void,
  options: { reserver?: boolean; appareil?: string } = {},
) {
  const appareil = options.appareil ?? idAppareil()
  let premiere = true
  const synchro = locale.sync(distante, { live: true, retry: true, back_off_function: (d) => Math.min(d === 0 ? 1000 : d * 2, 30_000) })
  synchro
    .on('change', (info) => {
      surEtat({ etat: 'envoi' })
      const docs = info.change.docs as unknown as Document[]
      Promise.all(docs.map((doc) => resoudreConflit(locale, doc._id, appareil)))
        .then(() => (info.direction === 'pull' ? signalerDoublons(locale, docs.filter((d): d is Patient => d.type === 'patient' && !(d as { _deleted?: boolean })._deleted)) : 0))
        .catch(() => undefined)
    })
    .on('paused', (err) => {
      surEtat(err ? { etat: 'hors-ligne' } : { etat: 'a-jour', derniere: new Date().toISOString(), erreur: undefined })
      if (err) return
      if (premiere) {
        premiere = false
        resoudreTousLesConflits(locale, appareil).catch(() => undefined)
      }
      if (options.reserver) remplirCarnets(locale, distante, (s) => dernierNumeroUtilise(locale, s), appareil).catch(() => undefined)
    })
    .on('active', () => surEtat({ etat: 'envoi' }))
    .on('denied', (err) => surEtat({ etat: 'erreur', erreur: expliquerErreur(err) }))
    .on('error', (err) => surEtat({ etat: 'erreur', erreur: expliquerErreur(err) }))
  return synchro
}

export function arreterSynchro() {
  for (const c of Object.keys(encours) as CibleSynchro[]) {
    encours[c]?.cancel()
    delete encours[c]
    changerEtat(c, { etat: 'arrete' })
  }
}

/** (Re)démarre la synchro avec les réglages enregistrés sur cet appareil. */
export function demarrerSynchro() {
  arreterSynchro()
  const reglages = lireReglages()
  for (const c of Object.keys(NOMS_CIBLES) as CibleSynchro[]) {
    const r = reglages[c]
    if (!r?.actif || verifierAdresse(r.adresse)) continue
    changerEtat(c, { etat: 'connexion', erreur: undefined })
    // Les carnets de numéros se réservent sur le relais Wi-Fi (ou sur la copie en ligne s'il n'y a pas de relais).
    const reserver = c === 'relais' || !reglages.relais?.actif
    encours[c] = relier(ouvrirBase(), baseDistante(r), (e) => changerEtat(c, e), { reserver })
  }
}

/** Un nouvel appareil rejoint la clinique : on efface ses données (d'essai) et on copie celles du relais. */
export async function rejoindre(r: ReglageCible) {
  arreterSynchro()
  await remplacerBaseLocale(async (db) => {
    await db.replicate.from(baseDistante(r))
  })
}
