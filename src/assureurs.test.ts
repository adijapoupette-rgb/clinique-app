import PouchDB from 'pouchdb-browser'
import { describe, expect, it } from 'vitest'
import { ASSUREURS_COURANTS, listeAssureurs, memoriserAssureur } from './assureurs'
import { obtenir, type Base } from './db/base'
import type { ListeAssureurs } from './db/types'

describe('liste des assurances', () => {
  it('contient les assurances courantes, même sur une installation vide', () => {
    const l = listeAssureurs()
    for (const a of ['MUGEFCI', 'NSIA Assurances', 'Allianz', 'SUNU Assurances']) expect(l).toContain(a)
    expect(l.length).toBe(ASSUREURS_COURANTS.length)
  })
  it('ajoute celles de la clinique sans doublon', () => {
    const l = listeAssureurs(['allianz', 'Mutuelle Ivoire'])
    expect(l.filter((a) => a.toLowerCase() === 'allianz')).toHaveLength(1)
    expect(l).toContain('Mutuelle Ivoire')
  })
})

describe('memoriserAssureur', () => {
  it('garde une « autre assurance » pour les prochains patients, une seule fois', async () => {
    const db = new PouchDB(`test-assureurs-${Math.random()}`, { adapter: 'memory' }) as unknown as Base
    await memoriserAssureur(db, 'Mutuelle Ivoire')
    await memoriserAssureur(db, 'mutuelle ivoire')
    await memoriserAssureur(db, 'NSIA Assurances') // déjà dans la liste courante : rien à garder
    expect((await obtenir<ListeAssureurs>(db, 'parametre:assureurs'))?.liste).toEqual(['Mutuelle Ivoire'])
  })
})
