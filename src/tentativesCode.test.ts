import { beforeEach, describe, expect, it } from 'vitest'
import { attenteRestante, ESSAIS_AUTORISES, noterEchec, noterReussite, texteAttente } from './tentativesCode'

beforeEach(() => localStorage.clear())

describe('limite des essais de code PIN', () => {
  it('4 codes faux : pas encore bloqué', () => {
    for (let i = 1; i < ESSAIS_AUTORISES; i++) expect(noterEchec('compte:a', 0)).toBe(0)
    expect(attenteRestante('compte:a', 0)).toBe(0)
  })

  it('5e code faux : bloqué 1 minute, puis 2, 4… au plus 15 minutes', () => {
    for (let i = 1; i < ESSAIS_AUTORISES; i++) noterEchec('compte:a', 0)
    expect(noterEchec('compte:a', 0)).toBe(60_000)
    expect(attenteRestante('compte:a', 30_000)).toBe(30_000)
    expect(attenteRestante('compte:a', 60_000)).toBe(0)
    expect(noterEchec('compte:a', 60_000)).toBe(120_000)
    expect(noterEchec('compte:a', 0)).toBe(240_000)
    for (let i = 0; i < 10; i++) noterEchec('compte:a', 0)
    expect(noterEchec('compte:a', 0)).toBe(15 * 60_000)
  })

  it('le blocage ne touche que ce compte, et un bon code remet à zéro', () => {
    for (let i = 0; i < ESSAIS_AUTORISES; i++) noterEchec('compte:a', 0)
    expect(attenteRestante('compte:b', 0)).toBe(0)
    noterReussite('compte:a')
    expect(attenteRestante('compte:a', 0)).toBe(0)
    expect(noterEchec('compte:a', 0)).toBe(0)
  })

  it('texte de l\'attente', () => {
    expect(texteAttente(30_000)).toBe('30 secondes')
    expect(texteAttente(60_000)).toBe('1 minute')
    expect(texteAttente(61_000)).toBe('2 minutes')
  })
})
