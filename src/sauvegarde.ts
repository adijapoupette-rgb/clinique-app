// Tâche 4.2 : sauvegarde de toutes les données dans un fichier, et restauration.
// Le fichier peut être gardé sur une clé USB, un autre PC ou Google Drive.
import { remplacerBaseLocale, type Base } from './db/base'
import type { Document } from './db/types'

export type FichierSauvegarde = { application: 'MEDIGEST'; version: 1; creeLe: string; fiches: number; documents: Document[] }

export async function creerSauvegarde(db: Base, maintenant = new Date()): Promise<FichierSauvegarde> {
  const tout = await db.allDocs({ include_docs: true })
  const documents = tout.rows
    .filter((r) => r.doc && !r.id.startsWith('_design/'))
    .map((r) => {
      const { _rev: _ignore, ...doc } = r.doc as Document & { _rev?: string }
      void _ignore
      return doc as Document
    })
  return { application: 'MEDIGEST', version: 1, creeLe: maintenant.toISOString(), fiches: documents.length, documents }
}

/** « medigest-sauvegarde-2026-12-19-1830.json » */
export function nomFichier(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `medigest-sauvegarde-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}

/** Lit un fichier de sauvegarde. Lance une erreur en français s'il n'est pas valable. */
export function lireSauvegarde(texte: string): FichierSauvegarde {
  let f: FichierSauvegarde
  try {
    f = JSON.parse(texte)
  } catch {
    throw new Error('Ce fichier n\'est pas une sauvegarde MEDIGEST.')
  }
  if (f?.application !== 'MEDIGEST' || !Array.isArray(f.documents)) throw new Error('Ce fichier n\'est pas une sauvegarde MEDIGEST.')
  if (f.version !== 1) throw new Error('Cette sauvegarde vient d\'une autre version de l\'app.')
  if (f.documents.some((d) => typeof d?._id !== 'string')) throw new Error('La sauvegarde est abîmée.')
  return f
}

/** Remplace toutes les données de cet appareil par celles de la sauvegarde. */
export async function restaurer(f: FichierSauvegarde): Promise<void> {
  await remplacerBaseLocale(async (db) => {
    await db.bulkDocs(f.documents)
  })
}

/** Fait télécharger la sauvegarde par le navigateur. */
export function telecharger(f: FichierSauvegarde) {
  const blob = new Blob([JSON.stringify(f)], { type: 'application/json' })
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(blob)
  lien.download = nomFichier(new Date(f.creeLe))
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000)
  localStorage.setItem('medigest-derniere-sauvegarde', f.creeLe)
}
