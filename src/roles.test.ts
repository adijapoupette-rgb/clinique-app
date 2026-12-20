import { describe, expect, it } from 'vitest'
import { aRole, peutFaire, peutVoir, roleVoit, voitMedical } from './roles'

describe('droits par rôle (need to know)', () => {
  it('l\'accueil coordonne mais ne voit ni le médical, ni les rapports, ni les réglages', () => {
    for (const p of ['/', '/patients', '/file-attente', '/rendez-vous', '/facturation']) expect(roleVoit('accueil', p)).toBe(true)
    for (const p of ['/consultations', '/examens', '/ordonnances', '/rapports', '/parametres', '/laboratoire']) expect(roleVoit('accueil', p)).toBe(false)
  })

  it('le médecin ne voit ni la caisse, ni les rapports', () => {
    expect(roleVoit('medecin', '/consultations')).toBe(true)
    expect(roleVoit('medecin', '/facturation')).toBe(false)
    expect(roleVoit('medecin', '/rapports')).toBe(false)
  })

  it('le laboratoire ne voit que ses examens', () => {
    expect(roleVoit('laboratoire', '/laboratoire')).toBe(true)
    for (const p of ['/patients', '/dossiers', '/consultations', '/facturation', '/file-attente']) expect(roleVoit('laboratoire', p)).toBe(false)
  })

  it('l\'infirmier voit la file (constantes) et les soins, rien d\'autre', () => {
    expect(roleVoit('infirmier', '/file-attente/passage:1/constantes')).toBe(true)
    expect(roleVoit('infirmier', '/soins')).toBe(true)
    for (const p of ['/patients', '/consultations', '/facturation', '/laboratoire']) expect(roleVoit('infirmier', p)).toBe(false)
  })

  it('l\'administrateur gère, sans contenu médical', () => {
    for (const p of ['/rapports', '/parametres', '/facturation']) expect(roleVoit('proprietaire', p)).toBe(true)
    for (const p of ['/consultations', '/examens', '/ordonnances', '/laboratoire']) expect(roleVoit('proprietaire', p)).toBe(false)
    expect(voitMedical({ role: 'proprietaire' })).toBe(false)
  })

  it('un compte à plusieurs rôles voit l\'ensemble de leurs pages', () => {
    const u = { role: 'accueil' as const, roles: ['accueil' as const, 'infirmier' as const] }
    expect(peutVoir(u, '/facturation')).toBe(true)
    expect(peutVoir(u, '/soins')).toBe(true)
    expect(peutVoir(u, '/consultations')).toBe(false)
    expect(aRole(u, 'infirmier')).toBe(true)
  })

  it('les sous-pages suivent les droits de leur rubrique', () => {
    expect(roleVoit('accueil', '/patients/MED-000001')).toBe(true)
    expect(roleVoit('medecin', '/consultations/passage:1')).toBe(true)
  })
})

describe('qui fait quoi (actions)', () => {
  const medecin = { role: 'medecin' as const }
  const accueil = { role: 'accueil' as const }
  const admin = { role: 'proprietaire' as const }
  const infirmier = { role: 'infirmier' as const }

  it('seul l\'accueil crée, modifie et admet un patient', () => {
    expect(peutFaire(accueil, 'creerPatient')).toBe(true)
    for (const u of [medecin, admin, infirmier]) {
      expect(peutFaire(u, 'creerPatient')).toBe(false)
      expect(peutFaire(u, 'enregistrerPassage')).toBe(false)
    }
    expect(peutVoir(medecin, '/patients/nouveau')).toBe(false)
    expect(peutVoir(medecin, '/patients/MED-000001/modifier')).toBe(false)
    expect(peutVoir(medecin, '/patients/MED-000001')).toBe(true)
    expect(peutVoir(accueil, '/patients/nouveau')).toBe(true)
  })

  it('le médecin ne prend pas de RDV depuis l\'agenda mais peut en annuler', () => {
    expect(peutVoir(medecin, '/rendez-vous/nouveau')).toBe(false)
    expect(peutFaire(medecin, 'annulerRdv')).toBe(true)
    expect(peutFaire(medecin, 'confirmerArrivee')).toBe(false)
  })

  it('l\'administrateur gère sans voir les patients ni la file', () => {
    expect(peutVoir(admin, '/patients')).toBe(false)
    expect(peutVoir(admin, '/file-attente')).toBe(false)
    expect(peutVoir(admin, '/facturation')).toBe(true)
    expect(peutVoir(admin, '/parametres')).toBe(true)
  })

  it('l\'infirmier saisit les constantes, sans créer de patient', () => {
    expect(peutVoir(infirmier, '/file-attente/passage:x/constantes')).toBe(true)
    expect(peutVoir(infirmier, '/patients/nouveau')).toBe(false)
  })

  it('plusieurs rôles : les droits s\'additionnent', () => {
    expect(peutFaire({ role: 'accueil', roles: ['accueil', 'infirmier'] }, 'creerPatient')).toBe(true)
  })
})
