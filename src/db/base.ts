// La base de données locale, rangée dans le navigateur (IndexedDB).
// Elle marche sans internet. La synchronisation entre appareils viendra plus tard (tâche 4.1).
import PouchDB from 'pouchdb-browser'
import { numeroDossier } from './numeroDossier'
import { genererDonneesTest } from './donneesTest'
import type { Compteur, Document } from './types'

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
    preparation = chargerDonneesTestSiVide(db).then(() => db)
  }
  return preparation
}

/** Être prévenu à chaque modification de la base (pour rafraîchir l'écran). */
export function abonner(rappel: () => void): () => void {
  abonnes.add(rappel)
  if (!ecoute) {
    ecoute = ouvrirBase()
      .changes({ since: 'now', live: true })
      .on('change', () => abonnes.forEach((r) => r()))
  }
  return () => {
    abonnes.delete(rappel)
  }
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
async function incrementer(db: Base, id: Compteur['_id']): Promise<number> {
  for (let essai = 0; essai < 5; essai++) {
    const compteur = (await obtenir<Compteur>(db, id)) ?? { _id: id, type: 'compteur', dernier: 0 }
    const suivant = compteur.dernier + 1
    try {
      await db.put({ ...compteur, dernier: suivant })
      return suivant
    } catch {
      // quelqu'un d'autre a pris le numéro en même temps : on réessaie
    }
  }
  throw new Error('Impossible de réserver un numéro')
}

/** Donne le prochain numéro de dossier libre (MED-000021, …) et le réserve. */
export async function prochainNumeroDossier(db: Base): Promise<string> {
  return numeroDossier(await incrementer(db, 'compteur:dossier'))
}

/** Prochain numéro de reçu (REC-000001, …). */
export async function prochainNumeroRecu(db: Base): Promise<string> {
  return `REC-${String(await incrementer(db, 'compteur:recu')).padStart(6, '0')}`
}

export type Comptes = { patients: number; medecins: number; services: number; rendezVous: number }

export async function compter(db: Base): Promise<Comptes> {
  const [patients, medecins, services, rendezVous] = await Promise.all(
    ['patient', 'medecin', 'service', 'rdv'].map((p) => lister(db, p).then((l) => l.length)),
  )
  return { patients, medecins, services, rendezVous }
}
