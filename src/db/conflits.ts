// Tâche 4.1 : quand deux appareils modifient la même fiche sans être reliés,
// la base garde les deux versions (« conflit »). On les règle ici, sans perdre de données.
import { creerNotification } from '../notifications'
import { prochainNumeroDossier, type Base } from './base'
import type { Compteur, Document, Patient, RendezVous } from './types'

type Version = Document & { _rev: string }

const memePersonne = (a: Patient, b: Patient) =>
  a.nom === b.nom && a.prenoms === b.prenoms && (a.telephone ?? '') === (b.telephone ?? '')

/** Règle le conflit d'un document s'il y en a un. Renvoie une phrase qui dit ce qui a été fait (ou null). */
export async function resoudreConflit(db: Base, id: string): Promise<string | null> {
  let gagnant: Version & { _conflicts?: string[] }
  try {
    gagnant = (await db.get(id, { conflicts: true })) as Version & { _conflicts?: string[] }
  } catch {
    return null
  }
  if (!gagnant._conflicts?.length) return null
  const perdants = (await Promise.all(gagnant._conflicts.map((rev) => db.get(id, { rev })))) as Version[]
  const supprimerPerdants = () => db.bulkDocs(perdants.map((p) => ({ _id: p._id, _rev: p._rev, _deleted: true }) as never))
  delete gagnant._conflicts

  // Compteurs (n° de dossier, n° de reçu) : on garde le plus grand pour ne jamais réutiliser un numéro.
  if (gagnant.type === 'compteur') {
    const max = Math.max(...[gagnant, ...perdants].map((c) => (c as Compteur).dernier))
    await db.put({ ...(gagnant as Compteur), dernier: max })
    await supprimerPerdants()
    return `Compteur ${id} remis à ${max}`
  }

  const messages: string[] = []

  // Deux patients différents ont reçu le même n° de dossier : on donne un nouveau numéro au second.
  if (gagnant.type === 'patient') {
    for (const p of perdants as unknown as Patient[]) {
      if (memePersonne(gagnant as unknown as Patient, p)) continue
      const numero = await prochainNumeroDossier(db)
      const { _rev: _ignore, ...reste } = p
      void _ignore
      await db.put({ ...reste, _id: `patient:${numero}`, numeroDossier: numero } as Patient)
      messages.push(`${p.nom} ${p.prenoms} avait reçu le même n° de dossier (${p.numeroDossier}) qu'un autre patient. Son nouveau numéro est ${numero}. Vérifie ses passages et ses paiements.`)
    }
  }

  // Le même créneau a été réservé deux fois : on garde le premier et on prévient l'accueil.
  if (gagnant.type === 'rendez-vous') {
    for (const r of perdants as unknown as RendezVous[]) {
      if (r.patientId === (gagnant as unknown as RendezVous).patientId) continue
      messages.push(`Créneau du ${r.date} à ${r.heure} réservé deux fois. Le rendez-vous de ${r.patientId.replace('patient:', '')} n'a pas été gardé : reprogramme-le.`)
    }
  }

  await supprimerPerdants()
  for (const message of messages) {
    await db.put(creerNotification({ pour: 'accueil', de: 'MEDIGEST', genre: 'conflit', message }))
  }
  return messages.join(' ') || `Conflit réglé : ${id}`
}
