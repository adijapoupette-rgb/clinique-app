import { describe, expect, it } from 'vitest'
import { nomAffiche, nouveauMedecin, nouveauService, SERVICES_COURANTS, verifierIdentite } from './equipe'
import type { Service } from './db/types'

const services: Service[] = [{ _id: 'service:gynecologie', type: 'service', nom: 'Gynécologie' }]

describe('nouveauService', () => {
  it('crée un service avec un identifiant propre', () => {
    expect(nouveauService('  Médecine   générale ', [])).toEqual({ _id: 'service:medecine-generale', type: 'service', nom: 'Médecine générale' })
  })
  it('refuse un nom vide ou un doublon', () => {
    expect(() => nouveauService(' ', [])).toThrow('nom du service')
    expect(() => nouveauService('gynécologie', services)).toThrow('existe déjà')
  })
})

describe('nouveauMedecin', () => {
  const base = { titre: 'Dr', nom: ' koné ', prenoms: 'Awa', serviceId: 'service:gynecologie', telephone: '07 07 00 01 01' }
  it('crée un médecin avec des horaires de départ', () => {
    const m = nouveauMedecin(base, [], services)
    expect(m._id).toBe('medecin:kone-awa')
    expect(m.nom).toBe('KONÉ')
    expect(m.telephone).toBe('0707000101')
    expect(m.horaires?.jours).toEqual([1, 2, 3, 4, 5])
  })
  it('vérifie le service, le téléphone et les doublons', () => {
    expect(() => nouveauMedecin({ ...base, serviceId: '' }, [], services)).toThrow('service')
    expect(() => nouveauMedecin({ ...base, telephone: '0707' }, [], services)).toThrow('10 chiffres')
    const m = nouveauMedecin(base, [], services)
    expect(() => nouveauMedecin(base, [m], services)).toThrow('existe déjà')
  })
  it('exige le téléphone du médecin', () => {
    expect(() => nouveauMedecin({ ...base, telephone: '' }, [], services)).toThrow('téléphone')
  })
})

describe('services courants', () => {
  it('la liste toute prête contient les services des données d\'essai, sans doublon', () => {
    for (const n of ['Médecine générale', 'Gynécologie', 'Cardiologie', 'Pneumologie']) expect(SERVICES_COURANTS).toContain(n)
    expect(new Set(SERVICES_COURANTS).size).toBe(SERVICES_COURANTS.length)
  })
})

describe('verifierIdentite (nouveau compte)', () => {
  it('nom, prénoms et téléphone sont obligatoires', () => {
    expect(() => verifierIdentite({ nom: '', prenoms: 'Aminata', telephone: '0707123456' })).toThrow('nom')
    expect(() => verifierIdentite({ nom: 'Kouassi', prenoms: ' ', telephone: '0707123456' })).toThrow('prénoms')
    expect(() => verifierIdentite({ nom: 'Kouassi', prenoms: 'Aminata', telephone: '' })).toThrow('téléphone')
    expect(() => verifierIdentite({ nom: 'Kouassi', prenoms: 'Aminata', telephone: '0707' })).toThrow('10 chiffres')
  })
  it('met le nom en majuscules et nettoie le téléphone', () => {
    const i = verifierIdentite({ nom: ' kouassi ', prenoms: 'Aminata', telephone: '07 07 12 34 56' })
    expect(i).toEqual({ nomFamille: 'KOUASSI', prenoms: 'Aminata', telephone: '0707123456' })
    expect(nomAffiche(i)).toBe('Aminata KOUASSI')
  })
})
