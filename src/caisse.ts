// Étape 3 : caisse. Montants en FCFA, toujours des entiers.
import type { Acte, ModePaiement, Paiement, Passage, Patient, Prestation } from './db/types'
import { normaliser } from './utils/texte'

export const MODES: { mode: ModePaiement; libelle: string; mobile: boolean }[] = [
  { mode: 'especes', libelle: 'Espèces', mobile: false },
  { mode: 'orange-money', libelle: 'Orange Money', mobile: true },
  { mode: 'mtn-momo', libelle: 'MTN MoMo', mobile: true },
  { mode: 'wave', libelle: 'Wave', mobile: true },
  { mode: 'moov-money', libelle: 'Moov Money', mobile: true },
  { mode: 'carte', libelle: 'Carte bancaire', mobile: false },
]
export const libelleMode = (m: ModePaiement) => MODES.find((x) => x.mode === m)?.libelle ?? m
export const modesVides = (): Record<ModePaiement, number> => ({ especes: 0, 'orange-money': 0, 'mtn-momo': 0, wave: 0, 'moov-money': 0, carte: 0 })

/** 12500 → "12 500 FCFA" */
export function fcfa(n: number): string {
  return `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`
}

/** Part assureur et part patient. La part assureur est arrondie au franc ; le patient paie le reste. */
export function calculerParts(prix: number, taux: number, couverte = true): { partAssureur: number; partPatient: number } {
  if (!Number.isInteger(prix) || prix < 0) throw new Error(`Prix impossible : ${prix}`)
  if (taux < 0 || taux > 100) throw new Error(`Taux impossible : ${taux}`)
  const partAssureur = couverte ? Math.round((prix * taux) / 100) : 0
  return { partAssureur, partPatient: prix - partAssureur }
}

/** Taux de prise en charge du patient (0 sans assurance). */
export function tauxPatient(p: Patient): { taux: number; assureur?: string } {
  return p.modeAdmission === 'assurance' && p.assurance ? { taux: p.assurance.taux, assureur: p.assurance.assureur } : { taux: 0 }
}

/** Prestation de consultation selon le service. */
export function prestationConsultation(serviceId: string): string {
  return serviceId === 'service:medecine-generale' ? 'prestation:consultation-generale' : 'prestation:consultation-specialiste'
}

/** Crée l'acte à payer pour une prestation demandée. */
export function creerActe(pr: Prestation, passage: Passage, patient: Patient, demandePar: string, maintenant = new Date()): Acte {
  const { taux, assureur } = tauxPatient(patient)
  const parts = calculerParts(pr.prix, taux, pr.couverte)
  return {
    _id: `acte:${maintenant.toISOString()}:${patient.numeroDossier}:${pr._id.replace('prestation:', '')}`,
    type: 'acte',
    passageId: passage._id,
    patientId: patient._id,
    prestationId: pr._id,
    nom: pr.nom,
    categorie: pr.categorie,
    prix: pr.prix,
    assureur: pr.couverte ? assureur : undefined,
    taux: pr.couverte ? taux : 0,
    ...parts,
    statut: 'a-payer',
    date: passage.date,
    demandePar,
  }
}

/** Trouve la prestation correspondant à un examen écrit par le médecin. */
export function prestationPourExamen(examen: string, prestations: Prestation[]): Prestation | undefined {
  const n = normaliser(examen)
  return prestations.find((p) => p.actif && normaliser(p.nom) === n)
}

export function totaux(actes: Pick<Acte, 'prix' | 'partAssureur' | 'partPatient'>[]) {
  return actes.reduce(
    (t, a) => ({ prix: t.prix + a.prix, assureur: t.assureur + a.partAssureur, patient: t.patient + a.partPatient }),
    { prix: 0, assureur: 0, patient: 0 },
  )
}

export function monnaieARendre(recu: number, aPayer: number): number {
  return Math.max(0, recu - aPayer)
}

export type SaisiePaiement = { mode: ModePaiement; reference?: string; recu?: number; remise: number; caissier: string; numeroRecu: string }

/** Vérifie la saisie. Renvoie un message d'erreur ou null. */
export function verifierPaiement(actes: Acte[], s: SaisiePaiement): string | null {
  if (actes.length === 0) return 'Aucune prestation à payer'
  if (actes.some((a) => a.statut !== 'a-payer')) return 'Une prestation est déjà payée ou annulée'
  const t = totaux(actes)
  if (!Number.isInteger(s.remise) || s.remise < 0) return 'Remise impossible'
  if (s.remise > t.patient) return 'La remise dépasse la part du patient'
  const aPayer = t.patient - s.remise
  if (s.mode === 'especes' && aPayer > 0 && (s.recu === undefined || s.recu < aPayer)) return 'Montant reçu insuffisant'
  return null
}

/** Tâche 3.2 : construit le paiement (le reçu). */
export function creerPaiement(actes: Acte[], patient: Patient, s: SaisiePaiement, maintenant = new Date()): Paiement {
  const erreur = verifierPaiement(actes, s)
  if (erreur) throw new Error(erreur)
  const t = totaux(actes)
  const iso = maintenant.toISOString()
  const p2 = (n: number) => String(n).padStart(2, '0')
  return {
    _id: `paiement:${iso}:${s.numeroRecu}`,
    type: 'paiement',
    numeroRecu: s.numeroRecu,
    patientId: patient._id,
    acteIds: actes.map((a) => a._id),
    lignes: actes.map((a) => ({ nom: a.nom, prix: a.prix, partAssureur: a.partAssureur, partPatient: a.partPatient })),
    totalPrix: t.prix,
    totalAssureur: t.assureur,
    remise: s.remise,
    montantPaye: t.patient - s.remise,
    assureur: actes.find((a) => a.assureur)?.assureur,
    mode: s.mode,
    reference: s.reference?.trim() || undefined,
    recu: s.mode === 'especes' ? s.recu : undefined,
    caissier: s.caissier,
    date: `${maintenant.getFullYear()}-${p2(maintenant.getMonth() + 1)}-${p2(maintenant.getDate())}`,
    heure: `${p2(maintenant.getHours())}:${p2(maintenant.getMinutes())}`,
    creeLe: iso,
  }
}

const valides = (paiements: Paiement[], date: string) => paiements.filter((p) => p.date === date && !p.annulation)

/** Tâche 3.6 : ce que la caisse d'un caissier doit contenir pour une journée. */
export function attenduCaisse(paiements: Paiement[], date: string, caissier: string) {
  const parMode = modesVides()
  for (const p of valides(paiements, date).filter((x) => x.caissier === caissier)) parMode[p.mode] += p.montantPaye
  return { parMode, especes: parMode.especes, total: Object.values(parMode).reduce((a, b) => a + b, 0) }
}

/** Tâche 3.7 : recettes d'une journée pour l'administrateur. */
export function resumeJournee(paiements: Paiement[], date: string) {
  const ok = valides(paiements, date)
  const parMode = modesVides()
  const parCaissier = new Map<string, { nombre: number; montant: number }>()
  const parPrestation = new Map<string, { nombre: number; montant: number; assureur: number }>()
  const parAssureur = new Map<string, { nombre: number; montant: number }>()
  let remises = 0
  for (const p of ok) {
    parMode[p.mode] += p.montantPaye
    const c = parCaissier.get(p.caissier) ?? { nombre: 0, montant: 0 }
    parCaissier.set(p.caissier, { nombre: c.nombre + 1, montant: c.montant + p.montantPaye })
    remises += p.remise
    for (const l of p.lignes) {
      const x = parPrestation.get(l.nom) ?? { nombre: 0, montant: 0, assureur: 0 }
      parPrestation.set(l.nom, { nombre: x.nombre + 1, montant: x.montant + l.partPatient, assureur: x.assureur + l.partAssureur })
    }
    if (p.assureur && p.totalAssureur > 0) {
      const a = parAssureur.get(p.assureur) ?? { nombre: 0, montant: 0 }
      parAssureur.set(p.assureur, { nombre: a.nombre + 1, montant: a.montant + p.totalAssureur })
    }
  }
  const trier = <T extends { montant: number }>(m: Map<string, T>) => [...m.entries()].map(([nom, v]) => ({ nom, ...v })).sort((a, b) => b.montant - a.montant)
  return {
    encaisse: ok.reduce((s, p) => s + p.montantPaye, 0),
    nombre: ok.length,
    partsAssureurs: ok.reduce((s, p) => s + p.totalAssureur, 0),
    remises,
    parMode,
    parCaissier: trier(parCaissier),
    parPrestation: trier(parPrestation),
    parAssureur: trier(parAssureur),
    annules: paiements.filter((p) => p.date === date && p.annulation),
  }
}

/** La consultation de ce passage est-elle payée ? (pas d'acte = ancien passage : on ne bloque pas) */
export function consultationPayee(actes: Acte[], passageId: string): boolean {
  const c = actes.filter((a) => a.passageId === passageId && a.categorie === 'consultation' && a.statut !== 'annule')
  return c.length === 0 || c.some((a) => a.statut === 'paye')
}
