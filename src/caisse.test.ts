import { describe, expect, it } from 'vitest'
import { attenduCaisse, calculerParts, creerActe, creerPaiement, fcfa, monnaieARendre, prestationPourExamen, resumeJournee, totaux, verifierPaiement } from './caisse'
import type { Acte, Passage, Patient, Prestation } from './db/types'

const prestation = (id: string, prix: number, couverte = true): Prestation => ({ _id: `prestation:${id}`, type: 'prestation', nom: id.toUpperCase(), categorie: 'analyse', prix, couverte, actif: true })
const patientAssure = { _id: 'patient:MED-000001', numeroDossier: 'MED-000001', modeAdmission: 'assurance', assurance: { assureur: 'Allianz', numeroCarte: 'X', taux: 80 } } as Patient
const patientSans = { _id: 'patient:MED-000002', numeroDossier: 'MED-000002', modeAdmission: 'aucun', assurance: null } as Patient
const passage = { _id: 'passage:1', date: '2026-12-19' } as Passage
const jour = new Date(2026, 11, 19, 10, 5)

describe('parts patient / assureur', () => {
  it('80 % de 10 000 FCFA → assureur 8 000, patient 2 000', () => {
    expect(calculerParts(10000, 80)).toEqual({ partAssureur: 8000, partPatient: 2000 })
  })
  it('arrondi au franc, le total est toujours juste', () => {
    const p = calculerParts(3333, 70)
    expect(p.partAssureur).toBe(2333)
    expect(p.partAssureur + p.partPatient).toBe(3333)
  })
  it('sans assurance ou prestation non couverte : le patient paie tout', () => {
    expect(calculerParts(5000, 0)).toEqual({ partAssureur: 0, partPatient: 5000 })
    expect(calculerParts(5000, 80, false)).toEqual({ partAssureur: 0, partPatient: 5000 })
  })
  it('refuse les montants impossibles', () => {
    expect(() => calculerParts(10.5, 80)).toThrow()
    expect(() => calculerParts(1000, 120)).toThrow()
  })
  it('acte : taux du patient assuré, 0 sinon', () => {
    const a = creerActe(prestation('nfs', 5000), passage, patientAssure, 'Dr X', jour)
    expect([a.taux, a.partAssureur, a.partPatient, a.assureur, a.statut]).toEqual([80, 4000, 1000, 'Allianz', 'a-payer'])
    const b = creerActe(prestation('nfs', 5000), passage, patientSans, 'Dr X', jour)
    expect([b.taux, b.partPatient]).toEqual([0, 5000])
  })
})

describe('paiement', () => {
  const a1 = creerActe(prestation('consultation', 10000), passage, patientAssure, 'Accueil', jour)
  const a2 = creerActe(prestation('nfs', 5000), passage, patientAssure, 'Dr X', new Date(2026, 11, 19, 10, 6))
  const s = { mode: 'especes' as const, recu: 5000, remise: 0, caissier: 'Aminata', numeroRecu: 'REC-000001' }

  it('totaux', () => {
    expect(totaux([a1, a2])).toEqual({ prix: 15000, assureur: 12000, patient: 3000 })
  })

  it('espèces : reçu, monnaie, reçu imprimable', () => {
    const p = creerPaiement([a1, a2], patientAssure, s, jour)
    expect([p.montantPaye, p.totalAssureur, p.assureur, p.recu, p.date, p.heure]).toEqual([3000, 12000, 'Allianz', 5000, '2026-12-19', '10:05'])
    expect(monnaieARendre(5000, 3000)).toBe(2000)
  })

  it('remise : jamais plus que la part du patient', () => {
    expect(creerPaiement([a1], patientAssure, { ...s, remise: 500 }, jour).montantPaye).toBe(1500)
    expect(verifierPaiement([a1], { ...s, remise: 3000 })).toMatch(/remise/)
  })

  it('espèces insuffisantes ; prestation déjà payée', () => {
    expect(verifierPaiement([a1], { ...s, recu: 1000 })).toMatch(/insuffisant/)
    expect(verifierPaiement([{ ...a1, statut: 'paye' } as Acte], s)).toMatch(/déjà payée/)
  })

  it('mobile money : pas besoin de montant reçu', () => {
    expect(verifierPaiement([a1], { ...s, mode: 'wave', recu: undefined, reference: 'W123' })).toBeNull()
  })
})

describe('clôture et rapports', () => {
  const a = creerActe(prestation('consultation', 10000), passage, patientAssure, 'Accueil', jour)
  const b = creerActe(prestation('nfs', 5000), passage, patientSans, 'Dr', jour)
  const p1 = creerPaiement([a], patientAssure, { mode: 'especes', recu: 2000, remise: 0, caissier: 'Aminata', numeroRecu: 'REC-1' }, jour)
  const p2 = creerPaiement([b], patientSans, { mode: 'orange-money', reference: 'OM1', remise: 0, caissier: 'Aminata', numeroRecu: 'REC-2' }, jour)
  const p3 = creerPaiement([b], patientSans, { mode: 'especes', recu: 5000, remise: 1000, caissier: 'Koffi', numeroRecu: 'REC-3' }, jour)
  const annule = { ...creerPaiement([b], patientSans, { mode: 'especes', recu: 5000, remise: 0, caissier: 'Aminata', numeroRecu: 'REC-4' }, jour), annulation: { par: 'Administrateur', motif: 'Erreur', le: '' } }
  const tous = [p1, p2, p3, annule]

  it('attendu en caisse par caissier (sans les annulés)', () => {
    const c = attenduCaisse(tous, '2026-12-19', 'Aminata')
    expect([c.especes, c.parMode['orange-money'], c.total]).toEqual([2000, 5000, 7000])
  })

  it('recettes du jour par mode, prestation, caissier, assureur', () => {
    const r = resumeJournee(tous, '2026-12-19')
    expect(r.encaisse).toBe(11000)
    expect(r.parMode.especes).toBe(6000)
    expect(r.parMode['orange-money']).toBe(5000)
    expect(r.parCaissier).toEqual([{ nom: 'Aminata', nombre: 2, montant: 7000 }, { nom: 'Koffi', nombre: 1, montant: 4000 }])
    expect(r.parAssureur).toEqual([{ nom: 'Allianz', nombre: 1, montant: 8000 }])
    expect(r.partsAssureurs).toBe(8000)
    expect(r.remises).toBe(1000)
    expect(r.annules).toHaveLength(1)
  })

  it('format FCFA et examen → prestation', () => {
    expect(fcfa(1250000)).toBe('1 250 000 FCFA')
    expect(prestationPourExamen('nfs', [prestation('nfs', 1)])?._id).toBe('prestation:nfs')
  })
})
