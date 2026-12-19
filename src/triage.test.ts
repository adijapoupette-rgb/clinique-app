import { describe, expect, it } from 'vitest'
import type { Passage } from './db/types'
import { ordreFile, trier } from './triage'

const P = (d: Partial<Passage>): Pick<Passage, 'constantes' | 'symptomes' | 'motif'> => ({ constantes: {}, symptomes: [], motif: 'Consultation', ...d })

describe('trier', () => {
  it('normal quand tout va bien', () => {
    expect(trier(P({ constantes: { temperature: 37, tensionSystolique: 120, tensionDiastolique: 80, frequenceCardiaque: 75 } }), 30)).toEqual({ niveau: 'normal', raisons: [] })
  })
  it('urgent : fièvre ≥ 40, tension très élevée, douleur thoracique, essoufflement', () => {
    expect(trier(P({ constantes: { temperature: 40.2 } }), 30).niveau).toBe('urgent')
    expect(trier(P({ constantes: { tensionSystolique: 185, tensionDiastolique: 100 } }), 50).raisons).toEqual(['tension très élevée (185/100)'])
    expect(trier(P({ symptomes: ['Douleur thoracique'] }), 50).niveau).toBe('urgent')
    expect(trier(P({ symptomes: ['Toux', 'Essoufflement'] }), 40).niveau).toBe('urgent')
  })
  it('urgent d\'après le motif écrit', () => {
    expect(trier(P({ motif: 'Enfant qui a fait des convulsions' }), 3)).toMatchObject({ niveau: 'urgent', raisons: ['convulsions'] })
    expect(trier(P({ motif: 'Accident de moto' }), 25).niveau).toBe('urgent')
  })
  it('prioritaire : forte fièvre, enfant de moins de 5 ans, personne âgée, grossesse', () => {
    expect(trier(P({ constantes: { temperature: 39.1 } }), 30).niveau).toBe('prioritaire')
    expect(trier(P({ constantes: { temperature: 38.6 } }), 3).raisons[0]).toContain('moins de 5 ans')
    expect(trier(P({ constantes: { temperature: 38.6 } }), 30).niveau).toBe('normal')
    expect(trier(P({}), 80).raisons).toEqual(['personne âgée (75 ans et plus)'])
    expect(trier(P({ motif: 'Femme enceinte, contrôle' }), 28).niveau).toBe('prioritaire')
  })
  it('chez l\'enfant, la tension et le pouls adultes ne comptent pas', () => {
    expect(trier(P({ constantes: { frequenceCardiaque: 120 } }), 4).niveau).toBe('normal')
  })
})

describe('ordreFile', () => {
  const p = (heure: string, statut: Passage['statut'], niveau: string) => ({ heureArrivee: heure, statut, niveau } as unknown as Passage & { niveau: 'urgent' | 'prioritaire' | 'normal' })
  it('en consultation, puis urgents, prioritaires, normaux (par heure), puis terminés', () => {
    const l = [p('08:00', 'termine', 'urgent'), p('08:10', 'en-attente', 'normal'), p('08:20', 'en-attente', 'prioritaire'), p('08:30', 'en-attente', 'urgent'), p('08:40', 'en-consultation', 'normal'), p('08:50', 'en-attente', 'normal')]
    expect(ordreFile(l, (x) => x.niveau).map((x) => x.heureArrivee)).toEqual(['08:40', '08:30', '08:20', '08:10', '08:50', '08:00'])
  })
})
