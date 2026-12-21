// Réunir deux dossiers du même patient (enregistré deux fois, par exemple sur deux postes d'accueil).
// Toutes ses visites, rendez-vous, actes et paiements passent dans le dossier gardé ;
// l'autre dossier disparaît, mais son numéro reste retrouvable par la recherche.
import { type Base } from './db/base'
import type { Patient } from './db/types'

const vide = (v: unknown) => v === undefined || v === null || v === ''

/** Le dossier gardé, complété par l'autre : on garde ses informations et on remplit les cases vides. */
export function patientReuni(garde: Patient, autre: Patient): Patient {
  const r: Patient = { ...garde }
  for (const cle of ['profession', 'commune', 'quartier', 'telephone', 'photo', 'photoDocument'] as const) {
    if (vide(r[cle]) && !vide(autre[cle])) (r as Record<string, unknown>)[cle] = autre[cle]
  }
  if (r.dateApproximative && autre.dateNaissance && !autre.dateApproximative) {
    r.dateNaissance = autre.dateNaissance
    r.dateApproximative = false
  }
  if (!r.personneAPrevenir.nom && autre.personneAPrevenir.nom) r.personneAPrevenir = autre.personneAPrevenir
  // Une assurance connue vaut mieux qu'une pièce d'identité, qui vaut mieux que rien.
  const rang = { assurance: 2, piece: 1, aucun: 0 }
  if (!r.assurance && autre.assurance) r.assurance = autre.assurance
  if (!r.pieceIdentite && autre.pieceIdentite) r.pieceIdentite = autre.pieceIdentite
  if (rang[autre.modeAdmission] > rang[r.modeAdmission]) r.modeAdmission = autre.modeAdmission
  const antecedents = [garde.antecedents, autre.antecedents].map((a) => a?.trim()).filter(Boolean)
  if (antecedents.length) r.antecedents = [...new Set(antecedents)].join('\n')
  r.anciensNumeros = [...new Set([...(garde.anciensNumeros ?? []), autre.numeroDossier, ...(autre.anciensNumeros ?? [])])]
  const differents = [...(garde.differentDe ?? []), ...(autre.differentDe ?? [])].filter((id) => id !== garde._id && id !== autre._id)
  if (differents.length) r.differentDe = [...new Set(differents)]
  else delete r.differentDe
  if (autre.creeLe < r.creeLe) r.creeLe = autre.creeLe
  return r
}

/** Réunit le dossier `retirerId` dans `garderId`. Renvoie le nombre de fiches déplacées (visites, RDV, actes, paiements). */
export async function reunirDossiers(db: Base, garderId: string, retirerId: string): Promise<number> {
  if (garderId === retirerId) throw new Error('Choisis deux dossiers différents')
  const garde = (await db.get(garderId)) as unknown as Patient
  const autre = (await db.get(retirerId)) as unknown as Patient
  const tout = await db.allDocs({ include_docs: true })
  const lies = tout.rows
    .map((r) => r.doc as unknown as { patientId?: string } & Record<string, unknown>)
    .filter((d) => d?.patientId === retirerId)
    .map((d) => ({ ...d, patientId: garderId }))
  if (lies.length) await db.bulkDocs(lies as never)
  await db.put(patientReuni(garde, autre) as never)
  await db.remove(autre._id, autre._rev!)
  return lies.length
}

/** Le dossier qui a gardé ce numéro après une réunion (pour les anciens liens). */
export const dossierActuel = (patients: Patient[], numero: string) => patients.find((p) => p.anciensNumeros?.includes(numero))
