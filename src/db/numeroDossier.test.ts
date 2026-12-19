import { describe, expect, it } from 'vitest'
import { lireNumeroDossier, numeroDossier } from './numeroDossier'

describe('numéro de dossier', () => {
  it('format MED-000001', () => {
    expect(numeroDossier(1)).toBe('MED-000001')
    expect(numeroDossier(45)).toBe('MED-000045')
    expect(numeroDossier(999_999)).toBe('MED-999999')
  })

  it('refuse les numéros impossibles', () => {
    expect(() => numeroDossier(0)).toThrow()
    expect(() => numeroDossier(1.5)).toThrow()
    expect(() => numeroDossier(1_000_000)).toThrow()
  })

  it('relit un numéro', () => {
    expect(lireNumeroDossier('MED-000045')).toBe(45)
    expect(lireNumeroDossier(' med-000002 ')).toBe(2)
    expect(lireNumeroDossier('MED-45')).toBeNull()
  })
})
