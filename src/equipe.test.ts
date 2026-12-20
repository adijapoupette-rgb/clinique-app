import { describe, expect, it } from 'vitest'
import { nouveauMedecin, nouveauService } from './equipe'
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
  it('accepte un médecin sans téléphone', () => {
    expect(nouveauMedecin({ ...base, telephone: '' }, [], services).telephone).toBe('')
  })
})
