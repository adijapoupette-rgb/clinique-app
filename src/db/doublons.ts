// Après la synchronisation : le même patient a-t-il été enregistré sur deux postes à la fois ?
// (ex. accueil 1 crée « KOUASSI Aya » pendant que l'accueil 2 crée « Kwasi Aïa », même téléphone)
// Si oui, l'accueil reçoit une notification avec les deux dossiers à vérifier.
import { creerNotification } from '../notifications'
import { doublonsProbables, nomComplet } from '../patients'
import { lister, type Base } from './base'
import type { Patient } from './types'

/** Vérifie les patients reçus des autres postes. Renvoie le nombre de doublons signalés. */
export async function signalerDoublons(db: Base, recus: Patient[]): Promise<number> {
  if (!recus.length) return 0
  const tous = await lister<Patient>(db, 'patient')
  let signales = 0
  for (const p of recus) {
    for (const q of doublonsProbables(tous, p)) {
      const [a, b] = [p, q].sort((x, y) => x.numeroDossier.localeCompare(y.numeroDossier))
      const n = creerNotification({
        pour: 'accueil',
        de: 'MEDIGEST',
        genre: 'conflit',
        message: `Ce patient a peut-être été enregistré deux fois, sur deux postes : ${nomComplet(a)} (${a.numeroDossier}) et ${nomComplet(b)} (${b.numeroDossier}). Vérifie avec le patient et, si c'est la même personne, réunis les deux dossiers.`,
        lien: `/patients/${a.numeroDossier}/fusionner?avec=${b.numeroDossier}`,
      })
      try {
        // Même identifiant sur tous les postes : le doublon n'est signalé qu'une fois.
        await db.put({ ...n, _id: `notif:doublon:${a.numeroDossier}:${b.numeroDossier}` })
        signales++
      } catch {
        // déjà signalé
      }
    }
  }
  return signales
}
