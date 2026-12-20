// Tâche 2.6 : notifications internes (médecins → accueil, accueil → médecin).
import { enregistrer, preparerBase } from './db/base'
import type { Destinataire, Notification } from './db/types'
import { aRole } from './roles'
import type { Utilisateur } from './utilisateur'

export function creerNotification(d: Omit<Notification, '_id' | 'type' | 'creeLe' | 'lue'>, maintenant = new Date()): Notification {
  const iso = maintenant.toISOString()
  return { ...d, _id: `notif:${iso}:${Math.random().toString(36).slice(2, 8)}`, type: 'notification', creeLe: iso, lue: false }
}

export async function envoyerNotification(d: Omit<Notification, '_id' | 'type' | 'creeLe' | 'lue'>) {
  await enregistrer(await preparerBase(), creerNotification(d))
}

/** Les notifications que cet utilisateur doit voir, les plus récentes d'abord.
 *  L'administrateur voit aussi celles de l'accueil ; le labo et l'infirmier, les leurs. */
export function notificationsPour(notifs: Notification[], u: Utilisateur | null): Notification[] {
  if (!u) return []
  const pourMoi = (pour: Destinataire) =>
    ((aRole(u, 'accueil') || aRole(u, 'proprietaire')) && pour === 'accueil') ||
    (aRole(u, 'medecin') && pour === u.medecinId) ||
    (aRole(u, 'laboratoire') && pour === 'laboratoire') ||
    (aRole(u, 'infirmier') && pour === 'infirmier')
  return notifs.filter((n) => pourMoi(n.pour)).sort((a, b) => b.creeLe.localeCompare(a.creeLe))
}

export const nonLues = (l: Notification[]) => l.filter((n) => !n.lue).length

/** Messages rapides proposés au médecin pour l'accueil. */
export const MESSAGES_RAPIDES = [
  'Résultat d\'examen disponible : ',
  'Merci d\'envoyer le patient suivant',
  'Je prends 15 minutes de retard',
  'Mon agenda de demain est modifié, merci de prévenir les patients',
]
