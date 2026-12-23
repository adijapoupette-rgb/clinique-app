import { describe, expect, it } from 'vitest'
import { genererDonneesTest } from './db/donneesTest'
import type { Passage } from './db/types'
import { compteursDuJour, dejaEnFile, fileDuJour, motifVisite, nouveauPassage, sansConsultation } from './passages'

const jour = new Date(2026, 11, 19, 10, 30)
const passages = genererDonneesTest(jour).filter((d): d is Passage => d.type === 'passage')

describe('passages et file d\'attente', () => {
  it('un nouveau passage entre en attente, daté du jour', () => {
    const p = nouveauPassage({ patientId: 'patient:MED-000009', motif: ' Fièvre ', symptomes: ['Fièvre'], serviceId: 'service:medecine-generale', medecinId: 'medecin:kone-awa', constantes: {} }, jour)
    expect(p.statut).toBe('en-attente')
    expect(p.date).toBe('2026-12-19')
    expect(p.heureArrivee).toBe('10:30')
    expect(p.motif).toBe('Fièvre')
    expect(p.avecRendezVous).toBe(false)
  })

  it('filtre par service et par statut, trié par heure', () => {
    const tous = fileDuJour(passages, { date: '2026-12-19' })
    expect(tous.map((p) => p.heureArrivee)).toEqual([...tous.map((p) => p.heureArrivee)].sort())
    const gyneco = fileDuJour(passages, { date: '2026-12-19', serviceId: 'service:gynecologie' })
    expect(gyneco.every((p) => p.serviceId === 'service:gynecologie')).toBe(true)
    const attente = fileDuJour(passages, { date: '2026-12-19', statut: 'en-attente' })
    expect(attente.every((p) => p.statut === 'en-attente')).toBe(true)
    expect(fileDuJour(passages, { date: '2026-12-18' })).toEqual([])
  })

  it('compteurs du jour', () => {
    expect(compteursDuJour(passages, '2026-12-19')).toEqual({ arrivees: 6, avecRdv: 2, sansRdv: 4 })
  })

  it('détecte un patient déjà en file', () => {
    expect(dejaEnFile(passages, 'patient:MED-000004', '2026-12-19')).toBeTruthy()
    expect(dejaEnFile(passages, 'patient:MED-000001', '2026-12-19')).toBeUndefined() // terminé
  })
})

describe('venu pour', () => {
  it('écrit le motif affiché dans la file', () => {
    expect(motifVisite('analyse', 'NFS, CRP')).toBe('Analyse : NFS, CRP')
    expect(motifVisite('controle', 'contrôle')).toBe('Contrôle')
    expect(motifVisite('consultation', '  ')).toBe('Consultation')
  })
  it('analyse, radio et soins se font sans médecin ; un ancien passage est une consultation', () => {
    expect((['analyse', 'radio', 'soins', 'controle', 'consultation', undefined] as const).map((venuPour) => sansConsultation({ venuPour }))).toEqual([true, true, true, false, false, false])
  })
})
