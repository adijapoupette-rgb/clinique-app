import PouchDB from 'pouchdb-browser'
import { describe, expect, it } from 'vitest'
import { chargerDonneesTestSiVide, compter, lister, prochainNumeroDossier, reinitialiserDonneesTest, type Base } from './base'
import { dateISO, genererDonneesTest } from './donneesTest'
import type { Patient, RendezVous } from './types'

let n = 0
const nouvelleBase = () => new PouchDB(`test-${n++}`, { adapter: 'memory' }) as Base

const jour = new Date(2026, 11, 19)

describe('données d\'essai', () => {
  const docs = genererDonneesTest(jour)
  const patients = docs.filter((d): d is Patient => d.type === 'patient')
  const rdv = docs.filter((d): d is RendezVous => d.type === 'rendez-vous')
  const ids = new Set(docs.map((d) => d._id))

  it('pas de doublon d\'identifiant', () => {
    expect(ids.size).toBe(docs.length)
  })

  it('numéros de dossier MED-000001 à MED-000020, téléphones à 10 chiffres', () => {
    expect(patients).toHaveLength(20)
    expect(patients[0].numeroDossier).toBe('MED-000001')
    expect(patients[19].numeroDossier).toBe('MED-000020')
    for (const p of patients) expect(p.telephone).toMatch(/^0\d{9}$/)
    expect(new Set(patients.map((p) => p.telephone)).size).toBe(patients.length)
  })

  it('taux d\'assurance entre 0 et 100', () => {
    for (const p of patients) {
      if (p.assurance) {
        expect(p.assurance.taux).toBeGreaterThanOrEqual(0)
        expect(p.assurance.taux).toBeLessThanOrEqual(100)
      }
    }
  })

  it('les rendez-vous (aujourd\'hui et les 2 jours suivants) pointent vers des patients, médecins et services existants', () => {
    expect(rdv.filter((r) => r.date === '2026-12-19')).toHaveLength(8)
    for (const r of rdv) {
      expect(['2026-12-19', '2026-12-20', '2026-12-21']).toContain(r.date)
      expect(ids.has(r.patientId)).toBe(true)
      expect(ids.has(r.medecinId)).toBe(true)
      expect(ids.has(r.serviceId)).toBe(true)
    }
  })

  it('dateISO', () => {
    expect(dateISO(new Date(2027, 0, 5))).toBe('2027-01-05')
  })
})

describe('base locale', () => {
  it('se remplit une seule fois', async () => {
    const db = nouvelleBase()
    expect(await chargerDonneesTestSiVide(db, jour)).toBe(true)
    expect(await chargerDonneesTestSiVide(db, jour)).toBe(false)
    expect(await compter(db)).toEqual({ patients: 20, medecins: 5, services: 4, rendezVous: 12 })
  })

  it('donne le numéro de dossier suivant, sans jamais le répéter', async () => {
    const db = nouvelleBase()
    await chargerDonneesTestSiVide(db, jour)
    expect(await prochainNumeroDossier(db)).toBe('MED-000021')
    expect(await prochainNumeroDossier(db)).toBe('MED-000022')
  })

  it('la réinitialisation efface les ajouts et remet les données de départ', async () => {
    const db = nouvelleBase()
    await chargerDonneesTestSiVide(db, jour)
    const p = (await lister<Patient>(db, 'patient'))[0]
    await db.put({ ...p, _id: 'patient:MED-000099', numeroDossier: 'MED-000099', _rev: undefined } as never)
    await db.put({ ...p, nom: 'MODIFIÉ' })
    expect((await compter(db)).patients).toBe(21)

    await reinitialiserDonneesTest(db, jour)
    const apres = await lister<Patient>(db, 'patient')
    expect(apres).toHaveLength(20)
    expect(apres[0].nom).toBe('KOFFI')
  })
})
