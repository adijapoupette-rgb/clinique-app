// Plusieurs postes d'accueil qui travaillent en même temps (demande d'Abdel du 21/12/2026).
// Chaque « poste » est une base en mémoire ; le « relais » aussi.
import PouchDB from 'pouchdb-browser'
import { describe, expect, it } from 'vitest'
import { dernierNumeroUtilise, lister, prochainNumeroDossier, prochainNumeroRecu, type Base } from './db/base'
import { numerosEnReserve, remplirCarnets, SEUIL_CARNET, TAILLE_CARNET } from './db/carnets'
import { ancetreCommun, fusionner, resoudreConflit } from './db/conflits'
import { signalerDoublons } from './db/doublons'
import type { Notification, Passage, Patient } from './db/types'
import { doublonsProbables } from './patients'
import { relier } from './synchro'

let n = 0
const nouvelle = () => new PouchDB(`postes-${n++}`, { adapter: 'memory' }) as Base
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

const fiche = (numero: string, nom: string, prenoms: string, telephone: string, appareil?: string, dateNaissance = '1990-01-01'): Patient =>
  ({
    _id: `patient:${numero}`, type: 'patient', numeroDossier: numero, nom, prenoms, sexe: 'F', dateNaissance, telephone,
    profession: '', commune: 'Cocody', quartier: '', personneAPrevenir: { nom: '', telephone: '' }, modeAdmission: 'aucun',
    assurance: null, pieceIdentite: null, creeLe: '2026-12-21T08:00:00.000Z', appareil,
  }) as Patient

/** Échange complet entre deux bases, puis chacune règle ses conflits. */
async function synchroniser(a: Base, b: Base, appareilA: string, appareilB: string) {
  await a.sync(b)
  for (const [db, app] of [[a, appareilA], [b, appareilB]] as const) {
    const ids = (await db.allDocs()).rows.map((r) => r.id)
    for (const id of ids) await resoudreConflit(db, id, app)
  }
  await a.sync(b)
}

const patients = (db: Base) => lister<Patient>(db, 'patient')
const notifications = (db: Base) => lister<Notification>(db, 'notif')
const utilise = (db: Base) => (s: 'dossier' | 'recu') => dernierNumeroUtilise(db, s)

describe('numéros uniques avec 5 postes d\'accueil', () => {
  it('chaque poste réserve son propre carnet sur le relais, même s\'ils demandent tous en même temps', async () => {
    const relais = nouvelle()
    const postes = Array.from({ length: 5 }, nouvelle)
    await Promise.all(postes.map((p, i) => remplirCarnets(p, relais, utilise(p), `poste${i}`)))
    const reserves = await Promise.all(postes.map((p) => numerosEnReserve(p, 'dossier')))
    const tous = reserves.flat()
    expect(tous).toHaveLength(5 * TAILLE_CARNET)
    expect(new Set(tous).size).toBe(tous.length) // aucun numéro donné à deux postes
  })

  it('5 postes créent 4 patients chacun SANS réseau : 20 numéros tous différents, aucun conflit', async () => {
    const relais = nouvelle()
    const postes = Array.from({ length: 5 }, nouvelle)
    for (const [i, p] of postes.entries()) await remplirCarnets(p, relais, utilise(p), `poste${i}`)
    // coupure du Wi-Fi : chacun travaille seul
    for (const [i, p] of postes.entries()) {
      for (let k = 0; k < 4; k++) {
        const numero = await prochainNumeroDossier(p)
        await p.put(fiche(numero, `PATIENT${i}${k}`, 'Test', `070000${i}${k}00`.slice(0, 10), `poste${i}`))
      }
    }
    // le Wi-Fi revient
    for (const p of postes) await p.sync(relais)
    for (const p of postes) await p.sync(relais)
    const recus = await patients(relais)
    expect(recus).toHaveLength(20)
    expect(new Set(recus.map((p) => p.numeroDossier)).size).toBe(20)
    const conflits = await relais.allDocs({ conflicts: true, include_docs: true } as PouchDB.Core.AllDocsOptions)
    expect(conflits.rows.filter((r) => (r.doc as { _conflicts?: string[] })._conflicts)).toHaveLength(0)
  })

  it('les numéros de reçu aussi sont uniques entre postes', async () => {
    const relais = nouvelle(), a = nouvelle(), b = nouvelle()
    await remplirCarnets(a, relais, utilise(a), 'a')
    await remplirCarnets(b, relais, utilise(b), 'b')
    const recus = [await prochainNumeroRecu(a), await prochainNumeroRecu(b), await prochainNumeroRecu(a), await prochainNumeroRecu(b)]
    expect(new Set(recus).size).toBe(4)
    for (const r of recus) expect(r).toMatch(/^REC-\d{6}$/)
  })

  it('le nouveau carnet commence après les dossiers existants et se recharge quand il en reste peu', async () => {
    const relais = nouvelle(), a = nouvelle()
    await a.put(fiche('MED-000020', 'ANCIEN', 'Test', '0101010101'))
    await remplirCarnets(a, relais, utilise(a), 'a')
    expect(await prochainNumeroDossier(a)).toBe('MED-000021')
    expect(await remplirCarnets(a, relais, utilise(a), 'a')).toBe(0) // encore assez de numéros
    for (let i = 0; i < TAILLE_CARNET - SEUIL_CARNET; i++) await prochainNumeroDossier(a)
    expect(await remplirCarnets(a, relais, utilise(a), 'a')).toBeGreaterThan(0)
    expect((await numerosEnReserve(a, 'dossier')).length).toBeGreaterThanOrEqual(SEUIL_CARNET)
  })

  it('sans relais (un seul appareil), on compte simplement 1, 2, 3…', async () => {
    const a = nouvelle()
    expect(await prochainNumeroDossier(a)).toBe('MED-000001')
    expect(await prochainNumeroDossier(a)).toBe('MED-000002')
    expect(await prochainNumeroRecu(a)).toBe('REC-000001')
  })

  it('relais injoignable : on continue avec les numéros en réserve', async () => {
    const a = nouvelle()
    const panne = { put: () => Promise.reject(Object.assign(new Error('réseau'), { status: 0 })) } as unknown as Base
    expect(await remplirCarnets(a, panne, utilise(a), 'a')).toBe(0)
    expect(await prochainNumeroDossier(a)).toBe('MED-000001')
  })

  it('synchro en continu : le carnet se réserve tout seul quand tout est à jour', async () => {
    const relais = nouvelle(), a = nouvelle()
    const s = relier(a, relais, () => undefined, { reserver: true, appareil: 'a' })
    for (let i = 0; i < 100 && (await numerosEnReserve(a, 'dossier')).length === 0; i++) await attendre(20)
    expect((await numerosEnReserve(a, 'dossier')).length).toBe(TAILLE_CARNET)
    s.cancel()
  })
})

describe('même dossier modifié sur deux postes', () => {
  it('fusion champ par champ', () => {
    const base = { nom: 'KONAN', telephone: '0707070707', quartier: '' }
    expect(fusionner({ ...base, telephone: '0505050505' }, { ...base, quartier: 'Angré' }, base))
      .toEqual({ fiche: { nom: 'KONAN', telephone: '0505050505', quartier: 'Angré' }, desaccords: [] })
    expect(fusionner({ ...base, telephone: '0505050505' }, { ...base, telephone: '0101010101' }, base).desaccords).toEqual(['telephone'])
    expect(fusionner({ nom: 'A', quartier: '' }, { nom: 'A', quartier: 'Riviera' }, null).fiche.quartier).toBe('Riviera')
  })

  it('le téléphone corrigé au poste 1 ET le quartier corrigé au poste 2 sont gardés, sans créer de second patient', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000005', 'KONAN', 'Affoué', '0707070707', 'a'))
    await a.sync(b)
    const pa = (await a.get('patient:MED-000005')) as unknown as Patient
    const pb = (await b.get('patient:MED-000005')) as unknown as Patient
    await a.put({ ...pa, telephone: '0505050505' })
    await b.put({ ...pb, quartier: 'Angré' })
    await synchroniser(a, b, 'a', 'b')
    for (const db of [a, b]) {
      const liste = await patients(db)
      expect(liste).toHaveLength(1)
      expect(liste[0].telephone).toBe('0505050505')
      expect(liste[0].quartier).toBe('Angré')
      expect((await db.get('patient:MED-000005', { conflicts: true }))._conflicts).toBeUndefined()
    }
  })

  it('même champ changé des deux côtés : une valeur est gardée et l\'accueil est prévenu une seule fois', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000006', 'KOUAMÉ', 'Jean', '0707070707', 'a'))
    await a.sync(b)
    await a.put({ ...((await a.get('patient:MED-000006')) as unknown as Patient), telephone: '0505050505' })
    await b.put({ ...((await b.get('patient:MED-000006')) as unknown as Patient), telephone: '0101010101' })
    await synchroniser(a, b, 'a', 'b')
    const pa = (await patients(a))[0], pb = (await patients(b))[0]
    expect(pa.telephone).toBe(pb.telephone)
    expect(['0505050505', '0101010101']).toContain(pa.telephone)
    for (const db of [a, b]) {
      const notifs = await notifications(db)
      expect(notifs).toHaveLength(1)
      expect(notifs[0].message).toMatch(/modifié en même temps.*téléphone/)
    }
  })

  it('passage : les constantes de l\'infirmier et le paiement de l\'accueil sont tous les deux gardés', async () => {
    const a = nouvelle(), b = nouvelle()
    const passage = { _id: 'passage:2026-12-21T08:00:00.000Z:MED-000001', type: 'passage', patientId: 'patient:MED-000001', statut: 'en-attente', constantes: {} } as unknown as Passage
    await a.put(passage)
    await a.sync(b)
    await a.put({ ...((await a.get(passage._id)) as unknown as Passage), constantes: { temperature: 38.5 } })
    await b.put({ ...((await b.get(passage._id)) as unknown as Passage), statut: 'en-consultation' })
    await synchroniser(a, b, 'a', 'b')
    for (const db of [a, b]) {
      const p = (await db.get(passage._id)) as unknown as Passage
      expect(p.constantes).toEqual({ temperature: 38.5 })
      expect(p.statut).toBe('en-consultation')
    }
  })

  it('ancêtre commun : trouvé quand la fiche vient du même dossier, absent sinon', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000007', 'X', 'Y', '0707070707'))
    await b.put(fiche('MED-000007', 'Z', 'W', '0101010101'))
    await a.replicate.from(b)
    const g = await a.get('patient:MED-000007', { conflicts: true, revs: true })
    const p = await a.get('patient:MED-000007', { rev: g._conflicts![0], revs: true })
    expect(ancetreCommun(g as never, p as never)).toBeNull()
  })
})

describe('même numéro donné à deux patients (cas rare : relais jamais joint)', () => {
  it('seul le poste qui a créé le second patient lui donne un nouveau numéro : 2 patients, pas 3', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000021', 'ZADI', 'Paul', '0544332211', 'a'))
    await b.put(fiche('MED-000021', 'KONAN', 'Marie', '0707070707', 'b'))
    await synchroniser(a, b, 'a', 'b')
    await synchroniser(a, b, 'a', 'b')
    for (const db of [a, b]) {
      const liste = await patients(db)
      expect(liste.map((p) => p.nom).sort()).toEqual(['KONAN', 'ZADI'])
      expect(new Set(liste.map((p) => p.numeroDossier)).size).toBe(2)
      expect((await notifications(db)).filter((x) => /même n° de dossier/.test(x.message))).toHaveLength(1)
    }
  })

  it('le même patient créé deux fois avec le même numéro : un seul dossier', async () => {
    const a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000022', 'ZADI', 'Paul', '0544332211', 'a'))
    await b.put({ ...fiche('MED-000022', 'ZADI', 'Paul', '0544332211', 'b'), quartier: 'Riviera' })
    await synchroniser(a, b, 'a', 'b')
    for (const db of [a, b]) {
      const liste = await patients(db)
      expect(liste).toHaveLength(1)
      expect(liste[0].quartier).toBe('Riviera')
    }
  })
})

describe('même patient enregistré sur deux postes', () => {
  it('doublon probable : même nom (même mal écrit) ET même téléphone ou même date de naissance', () => {
    const aya = fiche('MED-000030', 'KOUASSI', 'Aya', '0707123456', 'a', '1992-05-04')
    const kwasi = fiche('MED-000031', 'KWASI', 'Aïa', '0707123456', 'b', '1992-05-04')
    const enfant = fiche('MED-000032', 'KOUASSI', 'Junior', '0707123456', 'b', '2019-02-02') // même téléphone que sa mère
    const homonyme = fiche('MED-000033', 'KOUASSI', 'Aya', '0101010101', 'b', '1970-01-01')
    expect(doublonsProbables([aya, kwasi, enfant, homonyme], aya).map((p) => p.numeroDossier)).toEqual(['MED-000031'])
    expect(doublonsProbables([aya, { ...kwasi, differentDe: [aya._id] }], aya)).toEqual([])
  })

  it('après la synchro, l\'accueil est prévenu une seule fois, sur chaque poste', async () => {
    const relais = nouvelle(), a = nouvelle(), b = nouvelle()
    await a.put(fiche('MED-000040', 'KOUASSI', 'Aya', '0707123456', 'a'))
    await b.put(fiche('MED-000041', 'Kwasi', 'Aïa', '0707123456', 'b'))
    const sa = relier(a, relais, () => undefined, { appareil: 'a' })
    const sb = relier(b, relais, () => undefined, { appareil: 'b' })
    for (let i = 0; i < 100 && ((await notifications(a)).length === 0 || (await notifications(b)).length === 0); i++) await attendre(20)
    await attendre(200)
    sa.cancel()
    sb.cancel()
    for (const db of [a, b]) {
      const notifs = await notifications(db)
      expect(notifs).toHaveLength(1)
      expect(notifs[0].message).toMatch(/MED-000040.*MED-000041/)
    }
  })

  it('signalerDoublons ne signale pas deux fois la même paire', async () => {
    const a = nouvelle()
    const p1 = fiche('MED-000050', 'BAMBA', 'Awa', '0707000001', 'a')
    const p2 = fiche('MED-000051', 'BAMBA', 'Awa', '0707000001', 'b')
    await a.bulkDocs([p1, p2])
    expect(await signalerDoublons(a, [p2])).toBe(1)
    expect(await signalerDoublons(a, [p1, p2])).toBe(0)
  })
})
