import { describe, expect, it } from 'vitest'
import { dateCourte, dateLongue, heure } from './dates'

describe('dates', () => {
  const d = new Date(2026, 11, 15, 9, 5) // mardi 15 décembre 2026, 09:05

  it('date longue en français', () => {
    expect(dateLongue(d)).toBe('Mardi 15 décembre 2026')
  })

  it('date courte jj/mm/aaaa', () => {
    expect(dateCourte(d)).toBe('15/12/2026')
    expect(dateCourte(new Date(2027, 0, 3))).toBe('03/01/2027')
  })

  it('heure sur deux chiffres', () => {
    expect(heure(d)).toBe('09:05')
  })
})
