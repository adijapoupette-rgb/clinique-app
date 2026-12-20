import PouchDB from 'pouchdb-browser'
import memoire from 'pouchdb-adapter-memory'
import { describe, expect, it } from 'vitest'
import { choisirSonCode, codeCorrect, comptesEssai, creerCompte, peutDesactiver, reinitialiserCode, verifierCode } from './comptes'
import { prochainNumeroDossier, type Base } from './db/base'
import { resoudreConflit } from './db/conflits'
import type { Compte, Compteur, Notification, Patient } from './db/types'
import { creerSauvegarde, lireSauvegarde, nomFichier } from './sauvegarde'
import { estAdresseLocale, relier, verifierAdresse } from './synchro'

PouchDB.plugin(memoire)
let n = 0
const nouvelle = () => new PouchDB(`etape4-${n++}`, { adapter: 'memory' }) as Base
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

const patient = (numero: string, nom: string, telephone: string): Patient =>
  ({ _id: `patient:${numero}`, type: 'patient', numeroDossier: numero, nom, prenoms: 'Test', sexe: 'M', telephone, creeLe: '2026-12-19T08:00:00.000Z' }) as unknown as Patient

describe('4.3 : codes PIN', () => {
  it('refuse les codes trop courts ou trop simples', () => {
    expect(verifierCode('12')).toMatch(/4 à 6/)
    expect(verifierCode('12a4')).toMatch(/4 à 6/)
    expect(verifierCode('0000')).toMatch(/moins simple/)
    expect(verifierCode('2580')).toBeNull()
  })

  it('ne garde pas le code en clair et le vérifie', async () => {
    const c = await creerCompte({ nom: 'Fatou', roles: ['accueil'], code: '2580' })
    expect(c.pin).not.toContain('2580')
    expect(c.pin).toHaveLength(64)
    expect(await codeCorrect(c, '2580')).toBe(true)
    expect(await codeCorrect(c, '2581')).toBe(false)
  })

  it('les comptes d\'essai ont le code 1234', async () => {
    const [proprio] = comptesEssai([])
    expect(await codeCorrect(proprio, '1234')).toBe(true)
    expect(await codeCorrect(proprio, '0000')).toBe(false)
  })

  it('garde toujours au moins un administrateur actif', () => {
    const p1 = { role: 'proprietaire', actif: true } as Compte
    const p2 = { role: 'proprietaire', actif: true } as Compte
    expect(peutDesactiver(p1, [p1])).toBe(false)
    expect(peutDesactiver(p1, [p1, p2])).toBe(true)
  })
})

describe('code PIN personnel', () => {
  it('un compte créé par l\'administrateur a un code provisoire', async () => {
    const c = await creerCompte({ nom: 'Mariam', roles: ['accueil'], code: '2580' })
    expect(c.codeProvisoire).toBe(true)
    expect((await creerCompte({ nom: 'Patron', roles: ['proprietaire'], code: '2580', provisoire: false })).codeProvisoire).toBe(false)
  })

  it('la personne choisit son propre code : le provisoire ne marche plus', async () => {
    const c = await creerCompte({ nom: 'Mariam', roles: ['accueil'], code: '2580' })
    const perso = await choisirSonCode(c, '2580', '7391', '7391')
    expect(perso.codeProvisoire).toBe(false)
    expect(await codeCorrect(perso, '7391')).toBe(true)
    expect(await codeCorrect(perso, '2580')).toBe(false)
  })

  it('refuse un mauvais code actuel, deux codes différents, le même code', async () => {
    const c = await creerCompte({ nom: 'Mariam', roles: ['accueil'], code: '2580' })
    await expect(choisirSonCode(c, '1111', '7391', '7391')).rejects.toThrow('code actuel est faux')
    await expect(choisirSonCode(c, '2580', '7391', '7392')).rejects.toThrow('pas pareils')
    await expect(choisirSonCode(c, '2580', '2580', '2580')).rejects.toThrow('différent')
    await expect(choisirSonCode(c, '2580', '9999', '9999')).rejects.toThrow('moins simple')
  })

  it('code oublié : l\'administrateur réinitialise avec un nouveau code provisoire', async () => {
    const c = await choisirSonCode(await creerCompte({ nom: 'Mariam', roles: ['accueil'], code: '2580' }), '2580', '7391', '7391')
    const r = await reinitialiserCode(c, '4826')
    expect(r.codeProvisoire).toBe(true)
    expect(await codeCorrect(r, '4826')).toBe(true)
    expect(await codeCorrect(r, '7391')).toBe(false)
    await expect(reinitialiserCode(c, '12')).rejects.toThrow('4 à 6')
  })

  it('un compte d\'essai qui change de code n\'est plus « essai »', async () => {
    const [proprio] = comptesEssai([])
    const c = await choisirSonCode(proprio, '1234', '7391', '7391')
    expect(c.essai).toBe(false)
    expect(await codeCorrect(c, '1234')).toBe(false)
  })
})

describe('4.1 : synchronisation', () => {
  it('vérifie l\'adresse du relais', () => {
    expect(verifierAdresse('192.168.1.10')).toMatch(/invalide/)
    expect(verifierAdresse('http://192.168.1.10:5984')).toMatch(/nom de la base/)
    expect(verifierAdresse('http://192.168.1.10:5984/medigest')).toBeNull()
    expect(estAdresseLocale('http://192.168.1.10:5984/medigest')).toBe(true)
    expect(estAdresseLocale('https://exemple.cloudant.com/medigest')).toBe(false)
  })

  it('un patient créé à l\'accueil arrive chez le médecin', async () => {
    const accueil = nouvelle(), relais = nouvelle(), medecin = nouvelle()
    const s1 = relier(accueil, relais, () => undefined)
    const s2 = relier(medecin, relais, () => undefined)
    await accueil.put(patient('MED-000001', 'ZADI', '0544332211'))
    for (let i = 0; i < 50 && !(await medecin.get('patient:MED-000001').catch(() => null)); i++) await attendre(20)
    expect((await medecin.get('patient:MED-000001') as unknown as Patient).nom).toBe('ZADI')
    s1.cancel()
    s2.cancel()
  })

  it('le numéro de dossier suivant tient compte des dossiers reçus des autres appareils', async () => {
    const db = nouvelle()
    await db.put({ _id: 'compteur:dossier', type: 'compteur', dernier: 3 } as Compteur)
    await db.put(patient('MED-000007', 'REÇU', '0101010101'))
    expect(await prochainNumeroDossier(db)).toBe('MED-000008')
  })

  it('deux patients différents avec le même numéro : le second reçoit un nouveau numéro, rien n\'est perdu', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(patient('MED-000021', 'ZADI', '0544332211'))
    await b.put(patient('MED-000021', 'KONAN', '0707070707'))
    await a.replicate.from(b)
    await resoudreConflit(a, 'patient:MED-000021')
    const tous = (await a.allDocs({ include_docs: true, startkey: 'patient:', endkey: 'patient:\uffff' })).rows.map((r) => r.doc as unknown as Patient)
    expect(tous.map((p) => p.nom).sort()).toEqual(['KONAN', 'ZADI'])
    expect(new Set(tous.map((p) => p.numeroDossier)).size).toBe(2)
    expect((await a.get('patient:MED-000021', { conflicts: true }))._conflicts).toBeUndefined()
    const notifs = (await a.allDocs({ include_docs: true, startkey: 'notif:', endkey: 'notif:\uffff' })).rows.map((r) => r.doc as unknown as Notification)
    expect(notifs[0].genre).toBe('conflit')
  })

  it('compteur en conflit : on garde le plus grand', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put({ _id: 'compteur:recu', type: 'compteur', dernier: 12 } as Compteur)
    await b.put({ _id: 'compteur:recu', type: 'compteur', dernier: 15 } as Compteur)
    await a.replicate.from(b)
    await resoudreConflit(a, 'compteur:recu')
    expect((await a.get('compteur:recu') as unknown as Compteur).dernier).toBe(15)
  })
})

describe('4.2 : sauvegarde', () => {
  it('le fichier contient toutes les fiches et se relit', async () => {
    const db = nouvelle()
    await db.put(patient('MED-000001', 'ZADI', '0544332211'))
    const f = await creerSauvegarde(db, new Date('2026-12-19T18:30:00'))
    expect(f.fiches).toBe(1)
    expect(lireSauvegarde(JSON.stringify(f)).documents[0]._id).toBe('patient:MED-000001')
    expect(() => lireSauvegarde('{"a":1}')).toThrow(/pas une sauvegarde/)
    expect(nomFichier(new Date('2026-12-19T18:30:00'))).toBe('medigest-sauvegarde-2026-12-19-1830.json')
  })
})

describe('rejoindre / restaurer', () => {
  it('remplace les données de cet appareil', async () => {
    const { preparerBase, remplacerBaseLocale, lister } = await import('./db/base')
    const avant = await preparerBase()
    expect((await lister(avant, 'patient')).length).toBe(20)
    const source = nouvelle()
    await source.put(patient('MED-000099', 'SEUL', '0102030405'))
    const apres = await remplacerBaseLocale(async (db) => {
      await db.replicate.from(source)
    })
    expect((await lister<Patient>(apres, 'patient')).map((p) => p.nom)).toEqual(['SEUL'])
    expect(await preparerBase()).toBe(apres)
  })
})
