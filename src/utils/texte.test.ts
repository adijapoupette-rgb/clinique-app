import { describe, expect, it } from 'vitest'
import { calculerAge, dateDepuisAge, formaterTelephone, isoVersFr, nettoyerTelephone, normaliser, telephoneValide, telephoneWhatsApp } from './texte'

describe('texte et téléphones', () => {
  it('normalise accents, majuscules et espaces', () => {
    expect(normaliser("  KONÉ   Aïssatou ")).toBe('kone aissatou')
  })

  it('nettoie et valide les téléphones ivoiriens', () => {
    expect(nettoyerTelephone('07 07 12 34 56')).toBe('0707123456')
    expect(nettoyerTelephone('+225 07 07 12 34 56')).toBe('0707123456')
    expect(nettoyerTelephone('00225 0707123456')).toBe('0707123456')
    expect(telephoneValide('0707123456')).toBe(true)
    expect(telephoneValide('070712345')).toBe(false)
    expect(telephoneValide('7707123456')).toBe(false)
  })

  it('affiche le téléphone par paires', () => {
    expect(formaterTelephone('0707123456')).toBe('07 07 12 34 56')
  })

  it('numéro WhatsApp international', () => {
    expect(telephoneWhatsApp('07 07 12 34 56')).toBe('2250707123456')
  })
})

describe('âge et dates', () => {
  const jour = new Date(2026, 11, 19)
  it('âge en années révolues', () => {
    expect(calculerAge('1990-12-15', jour)).toBe(36)
    expect(calculerAge('1990-12-20', jour)).toBe(35)
    expect(calculerAge('2026-12-15', jour)).toBe(0)
    expect(calculerAge('', jour)).toBeNull()
  })

  it('date estimée depuis un âge', () => {
    expect(dateDepuisAge(40, jour)).toBe('1986-01-01')
  })

  it('date française', () => {
    expect(isoVersFr('2026-12-19')).toBe('19/12/2026')
  })
})
