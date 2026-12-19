// Aide n° 3 : tri à l'accueil. D'après les constantes, les symptômes et le motif,
// l'app signale les patients à faire passer en premier. Règles simples, inspirées des grilles
// de tri des urgences ; à relire par un médecin de la clinique. Le personnel garde la main.
import type { Passage, StatutPassage } from './db/types'
import { normaliser } from './utils/texte'

export type Niveau = 'urgent' | 'prioritaire' | 'normal'
export type Tri = { niveau: Niveau; raisons: string[] }

/** Mots du motif qui signalent une urgence (sans accents). */
const MOTIF_URGENT: [RegExp, string][] = [
  [/convuls/, 'convulsions'],
  [/(perte de |perdu )connaissance|inconscient|evanoui|malaise grave|coma/, 'perte de connaissance'],
  [/hemorragi|saigne(ment)? (abondant|beaucoup)|saigne beaucoup/, 'saignement abondant'],
  [/accident|traumatisme|chute grave|fracture ouverte/, 'accident'],
  [/brulure/, 'brûlure'],
  [/morsure|piqure de serpent|serpent/, 'morsure'],
  [/intoxica|empoisonn|a avale/, 'intoxication'],
  [/paralys|ne peut plus parler|bouche de travers/, 'signe d\'AVC'],
  [/(ne peut pas|n'arrive pas a|difficulte a|du mal a) respirer|etouff/, 'difficulté à respirer'],
]

const MOTIF_PRIORITAIRE: [RegExp, string][] = [
  [/enceinte|grossesse/, 'femme enceinte'],
  [/sang dans|vomit du sang|selles noires/, 'sang dans les vomissements ou les selles'],
]

/** Niveau de tri d'un passage. age = âge du patient en années (null si inconnu). */
export function trier(p: Pick<Passage, 'constantes' | 'symptomes' | 'motif'>, age: number | null): Tri {
  const urgent: string[] = []
  const prioritaire: string[] = []
  const c = p.constantes
  const adulte = age === null || age >= 15
  const petitEnfant = age !== null && age < 5
  const symptomes = new Set(p.symptomes)
  const motif = normaliser(p.motif)

  // Température
  const t = c.temperature
  if (t !== undefined) {
    if (t >= 40) urgent.push(`fièvre très forte (${t} °C)`)
    else if (t < 35) urgent.push(`température très basse (${t} °C)`)
    else if (t >= 39 || (petitEnfant && t >= 38.5)) prioritaire.push(`forte fièvre (${t} °C)${petitEnfant ? ' chez un enfant de moins de 5 ans' : ''}`)
  }

  // Tension et pouls (seuils adultes)
  if (adulte) {
    const s = c.tensionSystolique
    const d = c.tensionDiastolique
    if ((s ?? 0) >= 180 || (d ?? 0) >= 110) urgent.push(`tension très élevée (${s ?? '?'}/${d ?? '?'})`)
    else if (s !== undefined && s < 90) urgent.push(`tension basse (${s}/${d ?? '?'})`)
    else if ((s ?? 0) >= 160 || (d ?? 0) >= 100) prioritaire.push(`tension élevée (${s ?? '?'}/${d ?? '?'})`)

    const fc = c.frequenceCardiaque
    if (fc !== undefined) {
      if (fc > 130 || fc < 40) urgent.push(`pouls anormal (${fc}/min)`)
      else if (fc > 110) prioritaire.push(`pouls rapide (${fc}/min)`)
    }
  }

  // Symptômes cochés
  if (symptomes.has('Douleur thoracique')) urgent.push('douleur dans la poitrine')
  if (symptomes.has('Essoufflement')) urgent.push('essoufflement')
  if (symptomes.has('Vomissements') && symptomes.has('Diarrhée')) prioritaire.push('vomissements et diarrhée (risque de déshydratation)')
  if (petitEnfant && symptomes.has('Fièvre') && symptomes.has('Vomissements')) prioritaire.push('enfant de moins de 5 ans avec fièvre et vomissements')
  if (age !== null && age < 1) prioritaire.push('nourrisson de moins d\'un an')
  if (age !== null && age >= 75) prioritaire.push('personne âgée (75 ans et plus)')

  // Motif écrit par l'accueil
  for (const [mot, raison] of MOTIF_URGENT) if (mot.test(motif)) urgent.push(raison)
  for (const [mot, raison] of MOTIF_PRIORITAIRE) if (mot.test(motif)) prioritaire.push(raison)

  if (urgent.length) return { niveau: 'urgent', raisons: [...urgent, ...prioritaire] }
  if (prioritaire.length) return { niveau: 'prioritaire', raisons: prioritaire }
  return { niveau: 'normal', raisons: [] }
}

const RANG_STATUT: Record<StatutPassage, number> = { 'en-consultation': 0, 'en-attente': 1, termine: 5 }
const RANG_NIVEAU: Record<Niveau, number> = { urgent: 0, prioritaire: 1, normal: 2 }

/**
 * Ordre de la file : patients en consultation, puis ceux qui attendent (urgents d'abord,
 * puis prioritaires, puis par heure d'arrivée), puis ceux qui ont fini.
 */
export function ordreFile<T extends Passage>(liste: T[], niveau: (p: T) => Niveau): T[] {
  const rang = (p: T) => RANG_STATUT[p.statut] + (p.statut === 'en-attente' ? RANG_NIVEAU[niveau(p)] / 10 : 0)
  return [...liste].sort((a, b) => rang(a) - rang(b) || a.heureArrivee.localeCompare(b.heureArrivee))
}

/** Message envoyé au médecin quand un patient de sa file devient urgent. */
export function messageUrgence(nomPatient: string, tri: Tri): string {
  return `URGENT : ${nomPatient}, ${tri.raisons.join(', ')}. À voir en priorité.`
}
