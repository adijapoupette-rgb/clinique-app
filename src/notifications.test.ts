import { describe, expect, it } from 'vitest'
import type { Notification } from './db/types'
import { creerNotification, nonLues, notificationsPour } from './notifications'

const n = (pour: Notification['pour'], minute: number, lue = false) =>
  ({ ...creerNotification({ pour, de: 'x', genre: 'message', message: 'm' }, new Date(2026, 11, 19, 10, minute)), lue })

describe('notifications', () => {
  const liste = [n('accueil', 1), n('accueil', 5, true), n('medecin:kone-awa', 3), n('medecin:yao', 4)]

  it('chacun voit les siennes, les plus récentes d\'abord', () => {
    const accueil = notificationsPour(liste, { role: 'accueil', nom: 'Agent' })
    expect(accueil).toHaveLength(2)
    expect(accueil[0].lue).toBe(true) // 10:05 avant 10:01
    expect(notificationsPour(liste, { role: 'medecin', nom: 'Dr', medecinId: 'medecin:kone-awa' })).toHaveLength(1)
    expect(notificationsPour(liste, { role: 'proprietaire', nom: 'P' })).toHaveLength(2)
    expect(notificationsPour(liste, null)).toEqual([])
  })

  it('compte les non lues', () => {
    expect(nonLues(notificationsPour(liste, { role: 'accueil', nom: 'Agent' }))).toBe(1)
  })

  it('une nouvelle notification n\'est pas lue', () => {
    expect(creerNotification({ pour: 'accueil', de: 'a', genre: 'message', message: 'b' }).lue).toBe(false)
  })
})
