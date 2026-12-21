// La base de données locale, rangée dans le navigateur (IndexedDB).
// Elle marche sans internet. La synchronisation entre appareils est dans src/synchro.ts (tâche 4.1).
import PouchDB from 'pouchdb-browser'
import { lireNumeroDossier, numeroDossier } from './numeroDossier'
import { genererDonneesTest } from './donneesTest'
import { finDesCarnets, prendreEnReserve } from './carnets'
import type { Compteur, Document, Serie } from './types'

export type Base = PouchDB.Database<Document>

const NOM_BASE = 'medigest'

let base: Base | null = null
let preparation: Promise<Base> | null = null
let ecoute: PouchDB.Core.Changes<Document> | null = null
const abonnes = new Set<() => void>()

export function ouvrirBase(): Base {
  if (!base) base = new PouchDB<Document>(NOM_BASE)
  return base
}

/** Pour les tests : utiliser une autre base (en mémoire). */
export function changerBase(db: Base) {
  ecoute?.cancel()
  ecoute = null
  base = db
  preparation = null
}

/** Ouvre la base et, au tout premier lancement sur cet appareil, y met les données d'essai.
 *  Les écrans attendent cette promesse avant de lire. */
export function preparerBase(): Promise<Base> {
  if (!preparation) {
    const db = ouvrirBase()
    preparation = (installationVide() ? Promise.resolve(false) : chargerDonneesTestSiVide(db)).then(() => db)
  }
  return preparation
}

/** « Tout effacer » a été demandé : l'appareil reste vide, comme une nouvelle installation
 *  (on ne remet pas les données d'essai automatiquement). */
const CLE_VIDE = 'medigest-installation-vide'
export const installationVide = () => typeof localStorage !== 'undefined' && localStorage.getItem(CLE_VIDE) === '1'

/** Efface tout sur cet appareil : plus aucun compte, patient, médecin ni prix. */
export async function effacerTout(db: Base): Promise<void> {
  const tout = await db.allDocs()
  await db.bulkDocs(tout.rows.map((r) => ({ _id: r.id, _rev: r.value.rev, _deleted: true }) as never))
  localStorage.setItem(CLE_VIDE, '1')
}

function ecouter() {
  if (!ecoute) {
    ecoute = ouvrirBase()
      .changes({ since: 'now', live: true })
      .on('change', () => abonnes.forEach((r) => r()))
  }
}

/** Être prévenu à chaque modification de la base (pour rafraîchir l'écran). */
export function abonner(rappel: () => void): () => void {
  abonnes.add(rappel)
  ecouter()
  return () => {
    abonnes.delete(rappel)
  }
}

/** Efface la base de cet appareil et la remplace par une nouvelle, remplie par `remplir`
 *  (ex. : copier les données du relais quand un appareil rejoint la clinique). */
export async function remplacerBaseLocale(remplir: (db: Base) => Promise<void>): Promise<Base> {
  ecoute?.cancel()
  ecoute = null
  const ancienne = ouvrirBase()
  const nom = ancienne.name
  const options = (ancienne as unknown as { __opts?: PouchDB.Configuration.DatabaseConfiguration }).__opts
  await ancienne.destroy()
  const nouvelle = new PouchDB<Document>(nom, options?.adapter ? { adapter: options.adapter } : undefined)
  base = nouvelle
  preparation = remplir(nouvelle).then(() => nouvelle)
  await preparation
  if (abonnes.size) ecouter()
  abonnes.forEach((r) => r())
  return nouvelle
}

/** Remplit la base avec les données d'essai si elle est vide. Renvoie true si elle a été remplie. */
export async function chargerDonneesTestSiVide(db: Base, aujourdhui = new Date()): Promise<boolean> {
  const info = await db.info()
  if (info.doc_count > 0) return false
  await db.bulkDocs(genererDonneesTest(aujourdhui))
  return true
}

/** Efface tout et remet les données d'essai de départ. */
export async function reinitialiserDonneesTest(db: Base, aujourdhui = new Date()): Promise<void> {
  if (typeof localStorage !== 'undefined') localStorage.removeItem(CLE_VIDE)
  const tout = await db.allDocs()
  await db.bulkDocs(tout.rows.map((r) => ({ _id: r.id, _rev: r.value.rev, _deleted: true }) as never))
  await db.bulkDocs(genererDonneesTest(aujourdhui))
}

/** Tous les documents d'un type, ex. lister(db, 'patient') */
export async function lister<T extends Document>(db: Base, prefixe: string): Promise<T[]> {
  const res = await db.allDocs({ include_docs: true, startkey: `${prefixe}:`, endkey: `${prefixe}:\uffff` })
  return res.rows.map((r) => r.doc as unknown as T)
}

/** Un document par son identifiant (null s'il n'existe pas). */
export async function obtenir<T extends Document>(db: Base, id: string): Promise<T | null> {
  try {
    return (await db.get(id)) as unknown as T
  } catch {
    return null
  }
}

/** Crée ou met à jour un document. Renvoie le document avec sa nouvelle révision. */
export async function enregistrer<T extends Document>(db: Base, doc: T): Promise<T> {
  const res = await db.put(doc)
  return { ...doc, _rev: res.rev }
}

/** Réserve le numéro suivant d'un compteur (dossiers, reçus). */
async function incrementer(db: Base, id: Compteur['_id'], auMoins = 0): Promise<number> {
  for (let essai = 0; essai < 5; essai++) {
    const compteur = (await obtenir<Compteur>(db, id)) ?? { _id: id, type: 'compteur', dernier: 0 }
    const suivant = Math.max(compteur.dernier, auMoins) + 1
    try {
      await db.put({ ...compteur, dernier: suivant })
      return suivant
    } catch {
      // quelqu'un d'autre a pris le numéro en même temps : on réessaie
    }
  }
  throw new Error('Impossible de réserver un numéro')
}

/** Le plus grand numéro de dossier déjà utilisé (lit seulement les identifiants, c'est rapide). */
async function plusGrandDossier(db: Base): Promise<number> {
  const res = await db.allDocs({ startkey: 'patient:', endkey: 'patient:\uffff' })
  return res.rows.reduce((max, r) => Math.max(max, lireNumeroDossier(r.id.slice('patient:'.length)) ?? 0), 0)
}

/** Le plus grand numéro déjà utilisé d'une série (sert aussi à placer les nouveaux carnets). */
export async function dernierNumeroUtilise(db: Base, serie: Serie): Promise<number> {
  const compteur = await obtenir<Compteur>(db, `compteur:${serie}`)
  return Math.max(compteur?.dernier ?? 0, serie === 'dossier' ? await plusGrandDossier(db) : 0)
}

/** Numéro suivant d'une série : d'abord dans les carnets réservés par cet appareil (aucun autre poste
 *  ne peut avoir le même) ; sinon (pas de relais) on compte après tout ce qu'on connaît. */
async function prochainNumero(db: Base, serie: Serie, libre: (n: number) => Promise<boolean>): Promise<number> {
  const reserve = await prendreEnReserve(db, serie, libre)
  if (reserve !== null) return reserve
  for (let essai = 0; essai < 20; essai++) {
    const auMoins = Math.max(await dernierNumeroUtilise(db, serie), await finDesCarnets(db, serie))
    const n = await incrementer(db, `compteur:${serie}`, auMoins)
    if (await libre(n)) return n
  }
  throw new Error('Impossible de trouver un numéro libre')
}

/** Donne le prochain numéro de dossier libre (MED-000021, …) et le réserve.
 *  Avec plusieurs appareils, chaque poste pioche dans ses propres carnets : jamais deux fois le même numéro. */
export async function prochainNumeroDossier(db: Base): Promise<string> {
  const n = await prochainNumero(db, 'dossier', async (n) => !(await obtenir(db, `patient:${numeroDossier(n)}`)))
  return numeroDossier(n)
}

/** Prochain numéro de reçu (REC-000001, …). */
export async function prochainNumeroRecu(db: Base): Promise<string> {
  return `REC-${String(await prochainNumero(db, 'recu', async () => true)).padStart(6, '0')}`
}

export type Comptes = { patients: number; medecins: number; services: number; rendezVous: number }

export async function compter(db: Base): Promise<Comptes> {
  const [patients, medecins, services, rendezVous] = await Promise.all(
    ['patient', 'medecin', 'service', 'rdv'].map((p) => lister(db, p).then((l) => l.length)),
  )
  return { patients, medecins, services, rendezVous }
}
