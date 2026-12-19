// Met ce qui a été lu sur la carte dans le formulaire du patient.
// Règle : on ne remplit que les champs VIDES (on n'écrase jamais ce que l'accueil a tapé).
import type { ChampsCarte, LectureCarte } from './lectureCarte'
import type { FormulairePatient } from './patients'

export type MarquesLecture = Partial<Record<keyof FormulairePatient, 'sur' | 'incertain'>>

export function appliquerLecture(f: FormulairePatient, lecture: LectureCarte): { formulaire: FormulairePatient; marques: MarquesLecture; remplis: number } {
  const formulaire = { ...f }
  const marques: MarquesLecture = {}
  let remplis = 0

  const champs: [ChampsCarte, keyof FormulairePatient][] = [
    ['nom', 'nom'], ['prenoms', 'prenoms'], ['telephone', 'telephone'],
  ]
  if (f.modeAdmission === 'assurance') champs.push(['assureur', 'assureur'], ['numeroCarte', 'numeroCarte'], ['taux', 'taux'])
  if (f.modeAdmission === 'piece') champs.push(['numeroPiece', 'numeroPiece'])

  const poser = (cle: keyof FormulairePatient, valeur: string, sur: boolean) => {
    Object.assign(formulaire, { [cle]: valeur })
    marques[cle] = sur ? 'sur' : 'incertain'
    remplis++
  }

  for (const [source, cible] of champs) {
    const lu = lecture[source]
    if (lu && !String(f[cible] ?? '').trim()) poser(cible, lu.valeur, lu.sur)
  }
  if (lecture.sexe && !f.sexe) poser('sexe', lecture.sexe.valeur, lecture.sexe.sur)
  // Date : seulement si on n'a encore ni date ni âge
  if (lecture.dateNaissance && !f.dateNaissance && !f.age) {
    formulaire.connaitDate = true
    poser('dateNaissance', lecture.dateNaissance.valeur, lecture.dateNaissance.sur)
  }
  return { formulaire, marques, remplis }
}
