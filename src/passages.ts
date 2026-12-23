// Passages (venues à la clinique) et file d'attente.
import { dateISO } from './db/donneesTest'
import type { CategoriePrestation, Constantes, Passage, StatutPassage, VenuPour } from './db/types'
import { heure } from './utils/dates'


/** La liste « Venu pour ». categorie = prestations proposées quand le patient vient sans voir de médecin. */
export const VENU_POUR: { valeur: VenuPour; libelle: string; categorie?: CategoriePrestation }[] = [
  { valeur: 'analyse', libelle: 'Analyse', categorie: 'analyse' },
  { valeur: 'radio', libelle: 'Radio', categorie: 'imagerie' },
  { valeur: 'soins', libelle: 'Soins infirmiers', categorie: 'soin' },
  { valeur: 'controle', libelle: 'Contrôle' },
  { valeur: 'consultation', libelle: 'Consultation' },
]

/** Texte affiché dans la file : « Analyse : NFS, CRP », « Contrôle », « Consultation : Fièvre depuis 3 jours ». */
export function motifVisite(venuPour: VenuPour, precisions = ''): string {
  const libelle = VENU_POUR.find((v) => v.valeur === venuPour)!.libelle
  const p = precisions.trim()
  return p && p.toLowerCase() !== libelle.toLowerCase() ? `${libelle} : ${p}` : libelle
}

/** Le patient vient-il seulement pour une analyse, une radio ou un soin (sans voir de médecin) ? */
export const sansConsultation = (p: Pick<Passage, 'venuPour'>) => !!VENU_POUR.find((v) => v.valeur === p.venuPour)?.categorie

export const SYMPTOMES = [
  'Fièvre', 'Toux', 'Maux de tête', 'Fatigue', 'Courbatures', 'Frissons', 'Douleur abdominale', 'Nausées', 'Vomissements',
  'Diarrhée', 'Essoufflement', 'Douleur thoracique', 'Vertiges', 'Perte d\'appétit', 'Démangeaisons', 'Brûlures urinaires',
]

/** Nouveau passage « sans rendez-vous » : il entre en file d'attente. */
export function nouveauPassage(
  d: { patientId: string; motif: string; symptomes: string[]; serviceId: string; medecinId: string; constantes: Constantes; avecRendezVous?: boolean; rendezVousId?: string; venuPour?: VenuPour; medecinAPrevenirId?: string },
  maintenant = new Date(),
): Passage {
  const numero = d.patientId.replace('patient:', '')
  return {
    _id: `passage:${maintenant.toISOString()}:${numero}`,
    type: 'passage',
    patientId: d.patientId,
    date: dateISO(maintenant),
    heureArrivee: heure(maintenant),
    avecRendezVous: d.avecRendezVous ?? false,
    rendezVousId: d.rendezVousId,
    venuPour: d.venuPour,
    medecinAPrevenirId: d.medecinAPrevenirId,
    motif: d.motif.trim(),
    symptomes: d.symptomes,
    serviceId: d.serviceId,
    medecinId: d.medecinId,
    statut: 'en-attente',
    constantes: d.constantes,
  }
}

export type FiltreFile = { serviceId?: string; statut?: StatutPassage; medecinId?: string; date: string }

/** File d'attente du jour, filtrée et triée par heure d'arrivée. */
export function fileDuJour(passages: Passage[], f: FiltreFile): Passage[] {
  return passages
    .filter((p) => p.date === f.date)
    .filter((p) => !f.serviceId || p.serviceId === f.serviceId)
    .filter((p) => !f.statut || p.statut === f.statut)
    .filter((p) => !f.medecinId || p.medecinId === f.medecinId)
    .sort((a, b) => a.heureArrivee.localeCompare(b.heureArrivee))
}

/** Compteurs du tableau de bord : arrivées du jour, avec RDV, sans RDV. */
export function compteursDuJour(passages: Passage[], date: string) {
  const jour = passages.filter((p) => p.date === date)
  const avecRdv = jour.filter((p) => p.avecRendezVous).length
  return { arrivees: jour.length, avecRdv, sansRdv: jour.length - avecRdv }
}

/** Le patient est-il déjà dans la file d'un médecin aujourd'hui (pas encore terminé) ? */
export function dejaEnFile(passages: Passage[], patientId: string, date: string): Passage | undefined {
  return passages.find((p) => p.patientId === patientId && p.date === date && p.statut !== 'termine' && !sansConsultation(p))
}
