import { describe, expect, it } from 'vitest'
import { appliquerLecture } from './lectureFormulaire'
import { FORMULAIRE_VIDE } from './patients'

describe('appliquerLecture', () => {
  const lecture = {
    nom: { valeur: 'KOUADIO', sur: true },
    prenoms: { valeur: 'Aya', sur: false },
    dateNaissance: { valeur: '1988-07-14', sur: true },
    assureur: { valeur: 'NSIA Assurances', sur: true },
    numeroCarte: { valeur: 'NS-001', sur: true },
    taux: { valeur: '80', sur: false },
    numeroPiece: { valeur: 'NS-001', sur: true },
  }

  it('remplit les champs vides et les marque', () => {
    const r = appliquerLecture({ ...FORMULAIRE_VIDE, modeAdmission: 'assurance' }, lecture)
    expect(r.formulaire).toMatchObject({ nom: 'KOUADIO', prenoms: 'Aya', dateNaissance: '1988-07-14', connaitDate: true, assureur: 'NSIA Assurances', numeroCarte: 'NS-001', taux: '80', numeroPiece: '' })
    expect(r.marques).toEqual({ nom: 'sur', prenoms: 'incertain', dateNaissance: 'sur', assureur: 'sur', numeroCarte: 'sur', taux: 'incertain' })
    expect(r.remplis).toBe(6)
  })

  it('n\'écrase pas ce que l\'accueil a déjà tapé', () => {
    const r = appliquerLecture({ ...FORMULAIRE_VIDE, modeAdmission: 'piece', nom: 'KOFFI', age: '40', connaitDate: false }, lecture)
    expect(r.formulaire.nom).toBe('KOFFI')
    expect(r.formulaire.dateNaissance).toBe('')
    expect(r.formulaire.connaitDate).toBe(false)
    expect(r.formulaire.numeroPiece).toBe('NS-001')
    expect(r.formulaire.numeroCarte).toBe('')
    expect(r.marques.nom).toBeUndefined()
  })
})
