import { describe, expect, it } from 'vitest'
import { aRole, peutVoir, roleVoit, voitMedical } from './roles'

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
