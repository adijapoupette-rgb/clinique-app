// La base de données locale, rangée dans le navigateur (IndexedDB).
// Elle marche sans internet. La synchronisation entre appareils viendra plus tard (tâche 4.1).
import PouchDB from 'pouchdb-browser'
import { genererDonneesTest } from './donneesTest'
import type { Document } from './types'

export type Base = PouchDB.Database<Document>

const NOM_BASE = 'medigest'

let base: Base | null = null

export function ouvrirBase(): Base {
  if (!base) base = new PouchDB<Document>(NOM_BASE)
  return base
}

let preparation: Promise<Base> | null = null

/** Ouvre la base et, au tout premier lancement sur cet appareil, y met les données d'essai.
 *  Les écrans attendent cette promesse avant de lire. */
export function preparerBase(): Promise<Base> {
  if (!preparation) {
    const db = ouvrirBase()
    preparation = chargerDonneesTestSiVide(db).then(() => db)
  }
  return preparation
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
  const tout = await db.allDocs()
  await db.bulkDocs(tout.rows.map((r) => ({ _id: r.id, _rev: r.value.rev, _deleted: true }) as never))
  await db.bulkDocs(genererDonneesTest(aujourdhui))
}

/** Tous les documents d'un type, ex. lister(db, 'patient') */
export async function lister<T extends Document>(db: Base, prefixe: string): Promise<T[]> {
  const res = await db.allDocs({ include_docs: true, startkey: `${prefixe}:`, endkey: `${prefixe}:\uffff` })
  return res.rows.map((r) => r.doc as unknown as T)
}

export type Comptes = { patients: number; medecins: number; services: number; rendezVous: number }

export async function compter(db: Base): Promise<Comptes> {
  const [patients, medecins, services, rendezVous] = await Promise.all(
    ['patient', 'medecin', 'service', 'rdv'].map((p) => lister(db, p).then((l) => l.length)),
  )
  return { patients, medecins, services, rendezVous }
}
