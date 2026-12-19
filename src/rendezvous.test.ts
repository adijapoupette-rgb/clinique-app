import { describe, expect, it } from 'vitest'
import type { Medecin, RendezVous } from './db/types'
import { ajouterJours, creneaux, creneauxDuJour, nouveauRendezVous, prochainsJours, rdvAVenirPatient, travaille, verifierHoraires } from './rendezvous'

const medecin: Medecin = {
  _id: 'medecin:test', type: 'medecin', titre: 'Dr', nom: 'TEST', prenoms: 'A', serviceId: 'service:x', telephone: '',
  horaires: { jours: [1, 2, 3, 4, 5], debut: '08:00', fin: '12:00', pauseDebut: '10:00', pauseFin: '10:30', dureeRdv: 30 },
}
const rdv = (heure: string, statut: RendezVous['statut'] = 'a-venir', date = '2026-12-21'): RendezVous => ({
  _id: `rdv:${date}T${heure}`, type: 'rendez-vous', patientId: 'patient:MED-000001', medecinId: 'medecin:test', serviceId: 'service:x', date, heure, motif: '', statut,
})
const samedi = new Date(2026, 11, 19, 9, 0) // samedi 19/12/2026 9 h

describe('horaires et créneaux', () => {
  it('découpe la journée en créneaux, sans la pause', () => {
    expect(creneauxDuJour(medecin.horaires!)).toEqual(['08:00', '08:30', '09:00', '09:30', '10:30', '11:00', '11:30'])
  })

  it('jours travaillés', () => {
    expect(travaille(medecin, '2026-12-21')).toBe(true) // lundi
    expect(travaille(medecin, '2026-12-19')).toBe(false) // samedi
    expect(prochainsJours(medecin, '2026-12-19', 3)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23'])
  })

  it('un RDV pris occupe son créneau ; un RDV annulé le libère', () => {
    const c = creneaux(medecin, '2026-12-21', [rdv('08:30'), rdv('09:00', 'annule')], samedi)
    expect(c.find((x) => x.heure === '08:30')?.libre).toBe(false)
    expect(c.find((x) => x.heure === '09:00')?.libre).toBe(true)
  })

  it('aujourd\'hui : pas de créneau déjà passé ; pas de créneau dans le passé', () => {
    const lundi10h = new Date(2026, 11, 21, 10, 0)
    expect(creneaux(medecin, '2026-12-21', [], lundi10h).map((c) => c.heure)).toEqual(['10:30', '11:00', '11:30'])
    expect(creneaux(medecin, '2026-12-18', [], samedi)).toEqual([])
  })

  it('vérifie les horaires saisis', () => {
    expect(verifierHoraires(medecin.horaires!)).toBeNull()
    expect(verifierHoraires({ ...medecin.horaires!, fin: '07:00' })).toBeTruthy()
    expect(verifierHoraires({ ...medecin.horaires!, jours: [] })).toBeTruthy()
    expect(verifierHoraires({ ...medecin.horaires!, dureeRdv: 0 })).toBeTruthy()
    expect(verifierHoraires({ ...medecin.horaires!, pauseFin: undefined })).toBeTruthy()
  })

  it('dates', () => {
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('rendez-vous', () => {
  it('nouveau RDV à venir, motif par défaut', () => {
    const r = nouveauRendezVous({ patientId: 'patient:MED-000002', medecin, date: '2026-12-21', heure: '09:00', motif: ' ', creePar: 'Accueil' })
    expect(r.statut).toBe('a-venir')
    expect(r.motif).toBe('Consultation')
    expect(r.serviceId).toBe('service:x')
  })

  it('prochains RDV d\'un patient, sans les annulés ni les passés', () => {
    const l = rdvAVenirPatient([rdv('09:00', 'a-venir', '2026-12-22'), rdv('08:00', 'annule'), rdv('08:00', 'a-venir', '2026-12-10'), rdv('11:00')], 'patient:MED-000001', '2026-12-19')
    expect(l.map((r) => r.date + ' ' + r.heure)).toEqual(['2026-12-21 11:00', '2026-12-22 09:00'])
  })
})
