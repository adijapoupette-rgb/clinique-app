// Suivi du parcours d'un patient après la consultation : examens (laboratoire) et soins (infirmier).
// L'accueil voit où en est chaque patient, sans voir les résultats.
import type { Acte } from './db/types'

export const estExamen = (a: Pick<Acte, 'categorie'>) => a.categorie === 'analyse' || a.categorie === 'imagerie'
export const estSoin = (a: Pick<Acte, 'categorie'>) => a.categorie === 'soin'

export type Etape = { texte: string; genre: 'a-payer' | 'en-cours' | 'pret' }

/** Les étapes en cours d'un passage, ex. « 1 examen à payer », « Au labo (2) », « Résultats prêts ». */
export function etapesPassage(actes: Acte[], passageId: string): Etape[] {
  const siens = actes.filter((a) => a.passageId === passageId && a.statut !== 'annule')
  const etapes: Etape[] = []
  const compter = (l: Acte[], filtre: (a: Acte) => boolean) => l.filter(filtre).length
  const examens = siens.filter(estExamen)
  const soins = siens.filter(estSoin)
  const exAPayer = compter(examens, (a) => a.statut === 'a-payer')
  const exEnCours = compter(examens, (a) => a.statut === 'paye' && !a.realise)
  const exPrets = compter(examens, (a) => !!a.realise)
  const soAPayer = compter(soins, (a) => a.statut === 'a-payer')
  const soAFaire = compter(soins, (a) => a.statut === 'paye' && !a.realise)
  if (exAPayer) etapes.push({ texte: `${exAPayer} examen${exAPayer > 1 ? 's' : ''} à payer`, genre: 'a-payer' })
  if (exEnCours) etapes.push({ texte: `${examens.every((a) => a.categorie === 'imagerie') ? 'À la radio' : 'Au labo'} (${exEnCours})`, genre: 'en-cours' })
  if (exPrets && !exEnCours && !exAPayer) etapes.push({ texte: 'Résultats prêts', genre: 'pret' })
  if (soAPayer) etapes.push({ texte: `${soAPayer} soin${soAPayer > 1 ? 's' : ''} à payer`, genre: 'a-payer' })
  if (soAFaire) etapes.push({ texte: `Soins à faire (${soAFaire})`, genre: 'en-cours' })
  return etapes
}

/** Ce qu'un service doit faire : actes payés, pas encore faits, les plus anciens d'abord. */
export function aFaire(actes: Acte[], filtre: (a: Acte) => boolean): Acte[] {
  return actes.filter((a) => filtre(a) && a.statut === 'paye' && !a.realise).sort((a, b) => a._id.localeCompare(b._id))
}

/** Combien de demandes attendent encore le paiement (le service sait ce qui va arriver). */
export const enAttenteDePaiement = (actes: Acte[], filtre: (a: Acte) => boolean) => actes.filter((a) => filtre(a) && a.statut === 'a-payer').length
