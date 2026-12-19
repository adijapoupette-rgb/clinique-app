import { describe, expect, it } from 'vitest'
import { alertesConstantes, calculerImc, interpreterImc, valeursImpossibles } from './constantes'

describe('IMC', () => {
  it('poids / taille²', () => {
    expect(calculerImc(65, 165)).toBe(23.9)
    expect(calculerImc(90, 170)).toBe(31.1)
    expect(calculerImc(undefined, 170)).toBeNull()
  })

  it('interprétation', () => {
    expect(interpreterImc(17)).toBe('Maigreur')
    expect(interpreterImc(24.9)).toBe('Normal')
    expect(interpreterImc(25)).toBe('Surpoids')
    expect(interpreterImc(30)).toBe('Obésité')
  })
})

describe('alertes', () => {
  it('valeurs normales : aucune alerte', () => {
    expect(alertesConstantes({ temperature: 37, tensionSystolique: 120, tensionDiastolique: 80, frequenceCardiaque: 75, poids: 65, taille: 165 }, 36)).toEqual({})
  })

  it('fièvre, tension, pouls, IMC', () => {
    expect(alertesConstantes({ temperature: 38.5 }, 30).temperature).toBe('Fièvre')
    expect(alertesConstantes({ temperature: 39.8 }, 30).temperature).toBe('Forte fièvre')
    expect(alertesConstantes({ temperature: 35 }, 30).temperature).toBe('Température basse')
    expect(alertesConstantes({ tensionSystolique: 150, tensionDiastolique: 85 }, 50).tension).toBe('Tension élevée')
    expect(alertesConstantes({ tensionSystolique: 185, tensionDiastolique: 100 }, 50).tension).toBe('Tension très élevée')
    expect(alertesConstantes({ tensionSystolique: 85, tensionDiastolique: 55 }, 50).tension).toBe('Tension basse')
    expect(alertesConstantes({ frequenceCardiaque: 110 }, 30).frequenceCardiaque).toBe('Pouls rapide')
    expect(alertesConstantes({ poids: 95, taille: 170 }, 30).imc).toBe('Obésité')
  })

  it('enfant : seule la température compte', () => {
    expect(alertesConstantes({ temperature: 38.2, frequenceCardiaque: 120, poids: 15, taille: 100 }, 4)).toEqual({ temperature: 'Fièvre' })
  })

  it('fautes de frappe', () => {
    expect(valeursImpossibles({ temperature: 385, poids: 65 })).toEqual(['temperature'])
  })
})
