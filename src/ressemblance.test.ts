import { describe, expect, it } from 'vitest'
import { genererDonneesTest } from './db/donneesTest'
import type { Patient } from './db/types'
import { cleSon, identitesProches, motsProches, rechercheProche } from './ressemblance'

describe('cleSon', () => {
  it('même clé pour les orthographes qui se prononcent pareil', () => {
    expect(cleSon('Kwasi')).toBe(cleSon('KOUASSI'))
    expect(cleSon('Watara')).toBe(cleSon('OUATTARA'))
    expect(cleSon('Aïa')).toBe(cleSon('Aya'))
    expect(cleSon("N'Gessan")).toBe(cleSon('Nguessan'))
    expect(cleSon('Koulibali')).toBe(cleSon('COULIBALY'))
    expect(cleSon('Yaho')).toBe(cleSon('YAO'))
    expect(cleSon('Traore')).toBe(cleSon('TRAORÉ'))
    expect(cleSon('Dyara')).toBe(cleSon('DIARRA'))
  })
  it('des noms différents restent différents', () => {
    expect(cleSon('Koffi')).not.toBe(cleSon('Kouassi'))
    expect(cleSon('Bamba')).not.toBe(cleSon('Bah'))
  })
})

describe('motsProches', () => {
  it('accepte une faute de frappe sur un mot long', () => {
    expect(motsProches('Kouadoi', 'Kouadio')).toBe(false) // 2 lettres inversées = 2 changements
    expect(motsProches('Kouadia', 'Kouadio')).toBe(true)
    expect(motsProches('Ali', 'Ami')).toBe(false) // mot trop court : pas de tolérance
  })
})

describe('identitesProches', () => {
  it('nom et prénom écrits autrement, dans un autre ordre', () => {
    expect(identitesProches('Kwasi Aïa', 'KOUASSI Aya Mireille')).toBe(true)
    expect(identitesProches('Aya Kouassi', 'KOUASSI Aya')).toBe(true)
  })
  it('même nom mais autre prénom : pas la même personne', () => {
    expect(identitesProches('Kouassi Jean', 'KOUASSI Aya')).toBe(false)
  })
})

describe('rechercheProche', () => {
  const patients = genererDonneesTest(new Date(2026, 11, 19)).filter((d): d is Patient => d.type === 'patient')
  it('retrouve un patient tapé avec une autre orthographe', () => {
    const traore = patients.find((p) => p.nom === 'TRAORÉ')!
    expect(rechercheProche(patients, `Trawore ${traore.prenoms}`).map((p) => p.nom)).toContain('TRAORÉ')
  })
  it('rien pour une recherche trop courte', () => {
    expect(rechercheProche(patients, 'k')).toEqual([])
  })
})
