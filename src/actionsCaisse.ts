// Actions de caisse qui écrivent dans la base (étape 3).
import { creerActe, creerPaiement, prestationConsultation, prestationPourExamen, type SaisiePaiement } from './caisse'
import { enregistrer, lister, obtenir, preparerBase, prochainNumeroRecu } from './db/base'
import type { Acte, Cloture, DroitsCaisse, Paiement, Passage, Patient, Prestation } from './db/types'
import { creerNotification } from './notifications'
import { estExamen, estSoin } from './parcours'
import { sansConsultation } from './passages'
import { aRole } from './roles'
import { messageUrgence, trier } from './triage'
import { calculerAge } from './utils/texte'
import type { Utilisateur } from './utilisateur'

export type ActionCaisse = 'encaisser' | 'annuler' | 'remise'

/** Tâche 3.5 : l'administrateur peut tout ; l'accueil selon ses droits ; le médecin rien. */
export function peutCaisse(u: Utilisateur | null, droits: DroitsCaisse | null | undefined, action: ActionCaisse): boolean {
  if (!u) return false
  if (aRole(u, 'proprietaire')) return true
  if (aRole(u, 'accueil')) return !!droits?.[action]
  return false
}

/** Enregistre un passage et crée l'acte « consultation » à payer (tâche 3.2). */
export async function enregistrerPassage(passage: Passage, demandePar: string): Promise<void> {
  const db = await preparerBase()
  await enregistrer(db, passage)
  const patient = await obtenir<Patient>(db, passage.patientId)
  const pr = await obtenir<Prestation>(db, prestationConsultation(passage.serviceId))
  if (patient && pr) await enregistrer(db, creerActe(pr, passage, patient, demandePar))
  // Aide n° 3 : patient urgent → le médecin est prévenu tout de suite
  const tri = patient ? trier(passage, calculerAge(patient.dateNaissance)) : null
  if (patient && tri?.niveau === 'urgent') {
    await enregistrer(db, creerNotification({ pour: passage.medecinId as `medecin:${string}`, de: demandePar, genre: 'message', message: messageUrgence(`${patient.nom} ${patient.prenoms}`, tri), lien: '/file-attente' }))
  }
}

/** Patient venu pour une analyse, une radio ou un soin, sans consultation : seules ces prestations sont à payer. */
export async function enregistrerVisiteDirecte(passage: Passage, prestations: Prestation[], demandePar: string): Promise<void> {
  const db = await preparerBase()
  const patient = await obtenir<Patient>(db, passage.patientId)
  if (!patient) throw new Error('Patient introuvable')
  await enregistrer(db, passage)
  const debut = Date.now()
  for (const [i, pr] of prestations.entries()) await enregistrer(db, creerActe(pr, passage, patient, demandePar, new Date(debut + i)))
}

/** Visite sans consultation : elle se termine toute seule quand tout ce qui était demandé est fait. */
async function terminerVisiteDirecte(passageId: string) {
  const db = await preparerBase()
  const passage = await obtenir<Passage>(db, passageId)
  if (!passage || !sansConsultation(passage) || passage.statut === 'termine') return
  const siens = (await lister<Acte>(db, 'acte')).filter((a) => a.passageId === passageId && a.statut !== 'annule')
  if (siens.every((a) => a.realise)) await enregistrer(db, { ...passage, statut: 'termine' })
}

/**
 * Tâche 3.4 : les examens et soins demandés par le médecin deviennent des actes à payer.
 * Ce qui est retiré et pas encore payé est annulé. Renvoie les noms sans prix connu.
 */
export async function synchroniserActes(passage: Passage, demandes: string[], medecin: string): Promise<string[]> {
  const db = await preparerBase()
  const [prestations, actes, patient] = await Promise.all([lister<Prestation>(db, 'prestation'), lister<Acte>(db, 'acte'), obtenir<Patient>(db, passage.patientId)])
  if (!patient) return []
  const existants = actes.filter((a) => a.passageId === passage._id && a.categorie !== 'consultation' && a.statut !== 'annule')
  const sansPrix: string[] = []
  const voulues = new Set<string>()
  let i = 0
  for (const d of demandes) {
    const pr = prestationPourExamen(d, prestations)
    if (!pr) { sansPrix.push(d); continue }
    voulues.add(pr._id)
    if (!existants.some((a) => a.prestationId === pr._id)) {
      await enregistrer(db, creerActe(pr, passage, patient, medecin, new Date(Date.now() + i++)))
    }
  }
  for (const a of existants) {
    if (!voulues.has(a.prestationId) && a.statut === 'a-payer') await enregistrer(db, { ...a, statut: 'annule' })
  }
  return sansPrix
}

/** Tâches 3.2 / 3.3 : encaisse des actes et renvoie le reçu. */
export async function encaisser(acteIds: string[], saisie: Omit<SaisiePaiement, 'numeroRecu'>): Promise<Paiement> {
  const db = await preparerBase()
  const actes = (await Promise.all(acteIds.map((id) => obtenir<Acte>(db, id)))).filter((a): a is Acte => !!a)
  const patient = await obtenir<Patient>(db, actes[0]?.patientId ?? '')
  if (!patient) throw new Error('Patient introuvable')
  const numeroRecu = await prochainNumeroRecu(db)
  const paiement = creerPaiement(actes, patient, { ...saisie, numeroRecu })
  await enregistrer(db, paiement)
  for (const a of actes) await enregistrer(db, { ...a, statut: 'paye', paiementId: paiement._id })
  // Le laboratoire et l'infirmier sont prévenus qu'il y a un examen ou un soin payé à faire.
  const qui = `${patient.nom} ${patient.prenoms} (${patient.numeroDossier})`
  const examens = actes.filter(estExamen).map((a) => a.nom)
  const soins = actes.filter(estSoin).map((a) => a.nom)
  if (examens.length) await enregistrer(db, creerNotification({ pour: 'laboratoire', de: 'Accueil', genre: 'message', message: `Examen payé à faire : ${examens.join(', ')} — ${qui}`, lien: '/laboratoire' }))
  if (soins.length) await enregistrer(db, creerNotification({ pour: 'infirmier', de: 'Accueil', genre: 'message', message: `Soin payé à faire : ${soins.join(', ')} — ${qui}`, lien: '/soins' }))
  return paiement
}

/** Annule un paiement : les prestations redeviennent « à payer ». */
export async function annulerPaiement(p: Paiement, motif: string, u: Utilisateur) {
  if (!motif.trim()) throw new Error('Le motif est obligatoire')
  const db = await preparerBase()
  const actuel = (await obtenir<Paiement>(db, p._id)) ?? p
  if (actuel.annulation) return
  await enregistrer(db, { ...actuel, annulation: { par: u.nom, motif: motif.trim(), le: new Date().toISOString() } })
  for (const id of actuel.acteIds) {
    const a = await obtenir<Acte>(db, id)
    if (a && a.paiementId === actuel._id) await enregistrer(db, { ...a, statut: 'a-payer', paiementId: undefined })
  }
}

/** Tâche 3.4 : un examen ou soin ne peut être marqué « fait » que s'il est payé. */
export async function marquerRealise(a: Acte, note?: { texte: string; par: string }) {
  const db = await preparerBase()
  const actuel = (await obtenir<Acte>(db, a._id)) ?? a
  if (actuel.statut !== 'paye') throw new Error('Pas encore payé : envoyer le patient à la caisse.')
  const resultat = note?.texte.trim() ? { texte: note.texte.trim(), anormal: false, le: new Date().toISOString(), par: note.par } : actuel.resultat
  await enregistrer(db, { ...actuel, realise: true, resultat })
  await terminerVisiteDirecte(actuel.passageId)
}

/** Le laboratoire saisit le résultat d'un examen payé. Le médecin qui l'a demandé est prévenu,
 *  l'accueil aussi (sans le contenu du résultat : need to know). */
export async function enregistrerResultat(a: Acte, saisie: { texte: string; anormal: boolean; par: string }) {
  if (!saisie.texte.trim()) throw new Error('Écris le résultat.')
  const db = await preparerBase()
  const actuel = (await obtenir<Acte>(db, a._id)) ?? a
  if (actuel.statut !== 'paye') throw new Error('Pas encore payé : le patient doit passer à la caisse.')
  await enregistrer(db, { ...actuel, realise: true, resultat: { texte: saisie.texte.trim(), anormal: saisie.anormal, le: new Date().toISOString(), par: saisie.par } })
  await terminerVisiteDirecte(actuel.passageId)
  const passage = await obtenir<Passage>(db, actuel.passageId)
  const patient = await obtenir<Patient>(db, actuel.patientId)
  const qui = patient ? `${patient.nom} ${patient.prenoms} (${patient.numeroDossier})` : actuel.patientId
  const medecinId = passage?.medecinId || passage?.medecinAPrevenirId
  if (medecinId) {
    await enregistrer(db, creerNotification({ pour: medecinId as `medecin:${string}`, de: 'Laboratoire', genre: 'resultat', message: `Résultat disponible${saisie.anormal ? ' (ANORMAL)' : ''} : ${actuel.nom} — ${qui}`, lien: patient ? `/patients/${patient.numeroDossier}` : undefined }))
  }
  await enregistrer(db, creerNotification({ pour: 'accueil', de: 'Laboratoire', genre: 'resultat', message: `Résultat prêt : ${actuel.nom} — ${qui}`, lien: '/file-attente' }))
}

export async function enregistrerCloture(c: Omit<Cloture, '_id' | 'type' | 'creeLe'>) {
  const db = await preparerBase()
  const creeLe = new Date().toISOString()
  await enregistrer(db, { ...c, _id: `cloture:${c.date}:${c.caissier}:${creeLe}`, type: 'cloture', creeLe })
}
