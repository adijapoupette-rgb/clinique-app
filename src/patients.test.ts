import { describe, expect, it } from 'vitest'
import { genererDonneesTest } from './db/donneesTest'
import type { Patient } from './db/types'
import { doublonsPossibles, FORMULAIRE_VIDE, patientDepuisFormulaire, rechercherPatients, verifierFormulaire, type FormulairePatient } from './patients'

const patients = genererDonneesTest(new Date(2026, 11, 19)).filter((d): d is Patient => d.type === 'patient')
const noms = (l: Patient[]) => l.map((p) => p.nom)

describe('recherche de patients', () => {
  it('par téléphone, avec ou sans espaces', () => {
    expect(noms(rechercherPatients(patients, '07 07 12 34 56'))).toEqual(['LOUA'])
    expect(noms(rechercherPatients(patients, '+225 0707123456'))).toEqual(['LOUA'])
  })

  it('par nom, sans accents ni majuscules, dans n\'importe quel ordre', () => {
    expect(noms(rechercherPatients(patients, 'traore'))).toEqual(['TRAORÉ'])
    expect(noms(rechercherPatients(patients, 'aissatou koffi'))).toEqual(['KOFFI'])
  })

  it('par numéro de dossier', () => {
    expect(noms(rechercherPatients(patients, 'MED-000003'))).toEqual(['DIARRA'])
    expect(noms(rechercherPatients(patients, 'med3'))).toEqual(['DIARRA'])
  })

  it('rien si la recherche est vide', () => {
    expect(rechercherPatients(patients, '  ')).toEqual([])
  })
})

describe('anti-doublon', () => {
  it('même téléphone', () => {
    expect(noms(doublonsPossibles(patients, { nom: 'X', prenoms: 'Y', telephone: '07 07 12 34 56' }))).toEqual(['LOUA'])
  })

  it('mêmes nom et prénoms, accents et ordre ignorés', () => {
    expect(noms(doublonsPossibles(patients, { nom: 'Koffi', prenoms: 'Aissatou', telephone: '' }))).toEqual(['KOFFI'])
    expect(noms(doublonsPossibles(patients, { nom: 'Aissatou', prenoms: 'KOFFI', telephone: '' }))).toEqual(['KOFFI'])
  })

  it('même nom et même date de naissance', () => {
    expect(noms(doublonsPossibles(patients, { nom: 'bah', prenoms: 'Momo', telephone: '', dateNaissance: '2001-01-30' }))).toEqual(['BAH'])
  })

  it('personne de nouveau', () => {
    expect(doublonsPossibles(patients, { nom: 'NOUVEAU', prenoms: 'Patient', telephone: '0102030405' })).toEqual([])
  })
})

describe('formulaire patient', () => {
  const jour = new Date(2026, 11, 19)
  const base = { _id: 'patient:MED-000021', numeroDossier: 'MED-000021', creeLe: '2026-12-19T10:00:00.000Z' }
  const rempli: FormulairePatient = {
    ...FORMULAIRE_VIDE, nom: ' kouassi ', prenoms: 'Ange  Marie', sexe: 'F', dateNaissance: '1990-05-01',
    telephone: '07 08 09 10 11', modeAdmission: 'assurance', assureur: 'Allianz', numeroCarte: 'AZ-1', taux: '80',
  }

  it('formulaire vide : erreurs sur les champs obligatoires', () => {
    const e = verifierFormulaire(FORMULAIRE_VIDE, jour)
    expect(Object.keys(e).sort()).toEqual(['dateNaissance', 'modeAdmission', 'nom', 'prenoms', 'sexe', 'telephone'])
  })

  it('carte d\'assurance : assureur, n° de carte et taux 0–100 obligatoires', () => {
    expect(verifierFormulaire(rempli, jour)).toEqual({})
    expect(verifierFormulaire({ ...rempli, taux: '120' }, jour).taux).toBeTruthy()
    expect(verifierFormulaire({ ...rempli, numeroCarte: '' }, jour).numeroCarte).toBeTruthy()
  })

  it('pièce d\'identité : numéro obligatoire ; sans document : rien de plus', () => {
    expect(verifierFormulaire({ ...rempli, modeAdmission: 'piece', numeroPiece: '' }, jour).numeroPiece).toBeTruthy()
    expect(verifierFormulaire({ ...rempli, modeAdmission: 'aucun', assureur: '', numeroCarte: '', taux: '' }, jour)).toEqual({})
  })

  it('âge seulement', () => {
    const f = { ...rempli, connaitDate: false, dateNaissance: '', age: '45' }
    expect(verifierFormulaire(f, jour)).toEqual({})
    const p = patientDepuisFormulaire(f, base, jour)
    expect(p.dateNaissance).toBe('1981-01-01')
    expect(p.dateApproximative).toBe(true)
  })

  it('construit le patient : nom en majuscules, téléphone nettoyé, assurance', () => {
    const p = patientDepuisFormulaire(rempli, base, jour)
    expect(p.nom).toBe('KOUASSI')
    expect(p.prenoms).toBe('Ange Marie')
    expect(p.telephone).toBe('0708091011')
    expect(p.assurance).toEqual({ assureur: 'Allianz', numeroCarte: 'AZ-1', taux: 80 })
    expect(p.pieceIdentite).toBeNull()
  })
})

describe('anti-doublon : orthographe proche', () => {
  it('trouve KOFFI Aïssatou écrit « Kofi Aisatu »', () => {
    expect(noms(doublonsPossibles(patients, { nom: 'Kofi', prenoms: 'Aisatu', telephone: '' }))).toEqual(['KOFFI'])
  })
})
