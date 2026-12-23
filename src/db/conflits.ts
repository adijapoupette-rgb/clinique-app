// Quand deux appareils modifient la même fiche sans être reliés (ou exactement en même temps),
// la base garde les deux versions (« conflit »). On les règle ici, SANS PERDRE de données :
// - même fiche modifiée sur deux postes : on garde les changements des deux
//   (ex. le téléphone corrigé à l'accueil 1 ET le quartier corrigé à l'accueil 2) ;
// - deux patients différents ont reçu le même n° de dossier : le second reçoit un nouveau numéro ;
// - le même créneau de rendez-vous pris deux fois : l'accueil est prévenu ;
// - compteurs : on garde le plus grand.
// Tous les appareils règlent les conflits de la même façon : ils finissent d'accord.
import { creerNotification } from '../notifications'
import { prochainNumeroDossier, type Base } from './base'
import { idAppareil } from './carnets'
import type { Compteur, Document, Notification, Patient, RendezVous } from './types'

type Version = Document & { _rev: string; _revisions?: { start: number; ids: string[] }; _conflicts?: string[] }
type Fiche = Record<string, unknown>

const CHAMPS_TECHNIQUES = new Set(['_id', '_rev', '_revisions', '_conflicts', '_deleted'])
const pareil = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const vide = (v: unknown) => v === undefined || v === null || v === ''

/** Les révisions d'une version, de la plus récente à la plus ancienne ("3-abc", "2-def", "1-ghi"). */
function historique(v: Version): string[] {
  if (!v._revisions) return [v._rev]
  return v._revisions.ids.map((id, i) => `${v._revisions!.start - i}-${id}`)
}

/** La dernière version commune aux deux (null : créées séparément, sans rien en commun). */
export function ancetreCommun(a: Version, b: Version): string | null {
  const deB = new Set(historique(b))
  return historique(a).find((r) => deB.has(r)) ?? null
}

/**
 * Fusion champ par champ. `gagnant` est la version que la base a choisie, `autre` l'autre version,
 * `base` leur dernière version commune (null si inconnue).
 * - un champ changé d'un seul côté : on garde le changement ;
 * - changé des deux côtés de façon différente : on garde celui du gagnant et on le signale ;
 * - sans version commune : on garde le gagnant et on complète ses champs vides avec l'autre.
 */
export function fusionner(gagnant: Fiche, autre: Fiche, base: Fiche | null): { fiche: Fiche; desaccords: string[] } {
  const fiche: Fiche = {}
  const desaccords: string[] = []
  for (const cle of new Set([...Object.keys(gagnant), ...Object.keys(autre)])) {
    if (CHAMPS_TECHNIQUES.has(cle)) continue
    const g = gagnant[cle], a = autre[cle]
    let valeur = g
    if (!pareil(g, a)) {
      if (base) {
        const o = base[cle]
        if (pareil(g, o)) valeur = a // seul l'autre poste l'a changé
        else if (!pareil(a, o)) desaccords.push(cle) // changé des deux côtés
      } else if (vide(g)) {
        valeur = a
      }
    }
    if (valeur !== undefined) fiche[cle] = valeur
  }
  return { fiche, desaccords }
}

const sansTechnique = (d: Fiche) => Object.fromEntries(Object.entries(d).filter(([k]) => !CHAMPS_TECHNIQUES.has(k)))

const memePersonne = (a: Patient, b: Patient) =>
  a.nom === b.nom && a.prenoms === b.prenoms && (a.telephone ?? '') === (b.telephone ?? '')

const LIBELLES: Record<string, string> = {
  telephone: 'téléphone', nom: 'nom', prenoms: 'prénoms', dateNaissance: 'date de naissance', assurance: 'assurance',
  quartier: 'quartier', commune: 'commune', profession: 'profession', personneAPrevenir: 'personne à prévenir',
  pieceIdentite: 'pièce d\'identité', modeAdmission: 'document présenté', sexe: 'sexe',
}

/** Notification au même identifiant sur tous les appareils : elle n'apparaît qu'une fois après la synchro. */
async function prevenir(db: Base, cle: string, d: Pick<Notification, 'message' | 'lien'>) {
  const n = creerNotification({ pour: 'accueil', de: 'MEDIGEST', genre: 'conflit', ...d })
  try {
    await db.put({ ...n, _id: `notif:conflit:${cle}` })
  } catch {
    // déjà signalé
  }
}

/** Règle le conflit d'un document s'il y en a un. Renvoie une phrase qui dit ce qui a été fait (ou null). */
export async function resoudreConflit(db: Base, id: string, appareil = idAppareil()): Promise<string | null> {
  let gagnant: Version
  try {
    gagnant = (await db.get(id, { conflicts: true, revs: true })) as Version
  } catch {
    return null
  }
  if (!gagnant._conflicts?.length) return null
  const perdants = (await Promise.all(gagnant._conflicts.map((rev) => db.get(id, { rev, revs: true })))) as Version[]
  const aSupprimer: Version[] = []

  // Compteurs (n° de dossier, n° de reçu) : on garde le plus grand pour ne jamais réutiliser un numéro.
  if (gagnant.type === 'compteur') {
    const max = Math.max(...[gagnant, ...perdants].map((c) => (c as Compteur).dernier))
    if (max !== (gagnant as Compteur).dernier) await db.put({ ...(sansTechnique(gagnant) as Compteur), _id: id, _rev: gagnant._rev, dernier: max } as never)
    await db.bulkDocs(perdants.map((p) => ({ _id: p._id, _rev: p._rev, _deleted: true }) as never))
    return `Compteur ${id} remis à ${max}`
  }

  const messages: string[] = []
  let fiche: Fiche = sansTechnique(gagnant)

  for (const p of perdants) {
    const ancetre = ancetreCommun(gagnant, p)

    if (!ancetre && gagnant.type === 'patient' && !memePersonne(gagnant as Patient, p as Patient)) {
      // Deux patients différents ont reçu le même n° de dossier. Seul le poste qui a créé le second
      // lui donne un nouveau numéro (sinon chaque poste en donnerait un, et on aurait des doublons).
      const perdant = p as Patient & Version
      if (perdant.appareil && perdant.appareil !== appareil) continue
      const numero = await prochainNumeroDossier(db)
      await db.put({ ...sansTechnique(perdant), _id: `patient:${numero}`, numeroDossier: numero } as never)
      aSupprimer.push(p)
      const message = `${perdant.nom} ${perdant.prenoms} avait reçu le même n° de dossier (${perdant.numeroDossier}) qu'un autre patient. Son nouveau numéro est ${numero}. Vérifie ses passages et ses paiements.`
      messages.push(message)
      await prevenir(db, `${id}:${p._rev}`, { message, lien: `/patients/${numero}` })
      continue
    }

    if (!ancetre && gagnant.type === 'rendez-vous' && (p as RendezVous).patientId !== (gagnant as RendezVous).patientId) {
      // Le même créneau a été réservé deux fois : on garde le premier et on prévient l'accueil.
      const r = p as RendezVous
      const message = `Créneau du ${r.date.split('-').reverse().join('/')} à ${r.heure} réservé deux fois. Le rendez-vous de ${r.patientId.replace('patient:', '')} n'a pas été gardé : reprogramme-le.`
      messages.push(message)
      await prevenir(db, `${id}:${p._rev}`, { message, lien: `/patients/${r.patientId.replace('patient:', '')}` })
      aSupprimer.push(p)
      continue
    }

    // Même fiche modifiée sur deux postes : on garde les changements des deux.
    let base: Fiche | null = null
    if (ancetre) base = (await db.get(id, { rev: ancetre }).catch(() => null)) as Fiche | null
    const r = fusionner(fiche, sansTechnique(p), base)
    fiche = r.fiche
    aSupprimer.push(p)
    if (r.desaccords.length && gagnant.type === 'patient') {
      const pt = gagnant as Patient
      const champs = r.desaccords.map((c) => LIBELLES[c] ?? c).join(', ')
      const message = `Le dossier ${pt.numeroDossier} (${pt.nom} ${pt.prenoms}) a été modifié en même temps sur deux postes (${champs}). Vérifie ces informations avec le patient.`
      messages.push(message)
      await prevenir(db, `${id}:${p._rev}`, { message, lien: `/patients/${pt.numeroDossier}` })
    }
  }

  // On n'écrit une nouvelle version que si la fusion a changé quelque chose :
  // ainsi deux postes qui règlent le même conflit tombent d'accord sans en créer un nouveau.
  if (!pareil(fiche, sansTechnique(gagnant))) await db.put({ ...fiche, _id: id, _rev: gagnant._rev } as never)
  if (aSupprimer.length) await db.bulkDocs(aSupprimer.map((p) => ({ _id: p._id, _rev: p._rev, _deleted: true }) as never))
  return messages.join(' ') || `Conflit réglé : ${id}`
}

/** Règle tous les conflits présents dans la base (au démarrage de la synchro). */
export async function resoudreTousLesConflits(db: Base, appareil = idAppareil()): Promise<number> {
  const res = await db.allDocs({ conflicts: true, include_docs: true } as PouchDB.Core.AllDocsOptions)
  const ids = res.rows.filter((r) => (r.doc as { _conflicts?: string[] } | undefined)?._conflicts?.length).map((r) => r.id)
  for (const id of ids) await resoudreConflit(db, id, appareil)
  return ids.length
}
