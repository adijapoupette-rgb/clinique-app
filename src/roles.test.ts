import { describe, expect, it } from 'vitest'
import { MENU } from './menu'
import { peutVoir } from './roles'

describe('droits par rôle', () => {
  it('l\'accueil ne voit ni les consultations, ni les rapports, ni les paramètres', () => {
    expect(peutVoir('accueil', '/')).toBe(true)
    expect(peutVoir('accueil', '/facturation')).toBe(true)
    expect(peutVoir('accueil', '/consultations')).toBe(false)
    expect(peutVoir('accueil', '/rapports')).toBe(false)
    expect(peutVoir('accueil', '/parametres')).toBe(false)
  })

  it('le médecin ne voit ni la facturation, ni les rapports', () => {
    expect(peutVoir('medecin', '/consultations')).toBe(true)
    expect(peutVoir('medecin', '/facturation')).toBe(false)
    expect(peutVoir('medecin', '/rapports')).toBe(false)
  })

  it('le propriétaire voit tout le menu', () => {
    for (const e of MENU) expect(peutVoir('proprietaire', e.chemin)).toBe(true)
  })
})
