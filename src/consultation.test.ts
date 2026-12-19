import { describe, expect, it } from 'vitest'
import { cloturer, CONSULTATION_VIDE, lienWhatsApp, texteOrdonnance } from './consultation'
import { genererDonneesTest } from './db/donneesTest'
import type { Medecin, Passage, Patient } from './db/types'

const docs = genererDonneesTest(new Date(2026, 11, 19))
const passage = docs.find((d): d is Passage => d.type === 'passage' && d.statut === 'en-attente')!
const patient = docs.find((d): d is Patient => d._id === passage.patientId)!
const medecin = docs.find((d): d is Medecin => d._id === passage.medecinId)!

describe('consultation', () => {
  it('clôturer : passage terminé, lignes vides retirées', () => {
    const fini = cloturer(passage, {
      ...CONSULTATION_VIDE,
      diagnostic: ' Paludisme simple ',
      traitement: [{ medicament: 'Artéméther-luméfantrine', posologie: '4 cp matin et soir 3 jours' }, { medicament: ' ', posologie: '' }],
    }, new Date('2026-12-19T10:00:00Z'))
    expect(fini.statut).toBe('termine')
    expect(fini.consultation?.diagnostic).toBe('Paludisme simple')
    expect(fini.consultation?.traitement).toHaveLength(1)
    expect(fini.consultation?.clotureeLe).toBe('2026-12-19T10:00:00.000Z')
  })

  it('pas de clôture sans diagnostic', () => {
    expect(() => cloturer(passage, CONSULTATION_VIDE)).toThrow()
  })

  it('texte de l\'ordonnance pour WhatsApp', () => {
    const p = { ...passage, consultation: { ...CONSULTATION_VIDE, traitement: [{ medicament: 'Paracétamol 1 g', posologie: '3 fois par jour' }], recommandations: 'Repos' } }
    const t = texteOrdonnance(p, patient, medecin, 'Clinique Test')
    expect(t).toContain('Ordonnance')
    expect(t).toContain('19/12/2026')
    expect(t).toContain(patient.numeroDossier)
    expect(t).toContain('1. Paracétamol 1 g — 3 fois par jour')
    expect(t).toContain('Recommandations : Repos')
  })

  it('lien WhatsApp', () => {
    expect(lienWhatsApp('2250707123456', 'a b')).toBe('https://wa.me/2250707123456?text=a%20b')
  })
})
