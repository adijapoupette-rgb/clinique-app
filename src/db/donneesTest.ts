// Données FICTIVES pour tester l'app. Aucun vrai patient ici.
import { creerActe, creerPaiement, prestationConsultation } from '../caisse'
import { comptesEssai } from '../comptes'
import { slug } from '../utils/texte'
import { numeroDossier } from './numeroDossier'
import type { Acte, Compteur, DroitsCaisse, Paiement, Prestation, Document, Horaires, ListeAssureurs, Notification, Medecin, Passage, Patient, RendezVous, Service } from './types'

export const ASSUREURS = ['Allianz', 'NSIA Assurances', 'MUGEFCI', 'Sanlam', 'AXA', 'SUNU Assurances']

const SERVICES: [string, string][] = [
  ['medecine-generale', 'Médecine générale'],
  ['gynecologie', 'Gynécologie'],
  ['cardiologie', 'Cardiologie'],
  ['pneumologie', 'Pneumologie'],
]

const LUN_SAM = [1, 2, 3, 4, 5, 6]
// [titre, nom, prénoms, service, téléphone, horaires]
const MEDECINS: [string, string, string, string, string, Horaires][] = [
  ['Dr', 'KONÉ', 'Awa', 'medecine-generale', '0707000101', { jours: LUN_SAM, debut: '08:00', fin: '17:00', pauseDebut: '12:30', pauseFin: '13:30', dureeRdv: 30 }],
  ['Dr', 'YAO', 'Kouassi Jean', 'medecine-generale', '0505000102', { jours: [1, 2, 3, 4, 5], debut: '08:00', fin: '14:00', dureeRdv: 20 }],
  ['Dr', 'TOURÉ', 'Mariam', 'gynecologie', '0101000103', { jours: LUN_SAM, debut: '09:00', fin: '15:00', dureeRdv: 30 }],
  ['Dr', 'N\'GUESSAN', 'Serge', 'cardiologie', '0707000104', { jours: [2, 4, 6], debut: '08:00', fin: '16:00', pauseDebut: '12:00', pauseFin: '13:00', dureeRdv: 30 }],
  ['Dr', 'BAMBA', 'Ibrahim', 'pneumologie', '0505000105', { jours: LUN_SAM, debut: '13:00', fin: '18:00', dureeRdv: 30 }],
]

// [nom, prénoms, sexe, naissance, téléphone, profession, commune, quartier, assurance [assureur, taux] ou null]
type LignePatient = [string, string, 'F' | 'M', string, string, string, string, string, [string, number] | null]
const PATIENTS: LignePatient[] = [
  ['KOFFI', 'Aïssatou', 'F', '1988-03-12', '0707123401', 'Commerçante', 'Cocody', 'Angré', ['Allianz', 80]],
  ['TRAORÉ', 'Moussa', 'M', '1975-07-25', '0505123402', 'Chauffeur', 'Yopougon', 'Niangon', null],
  ['DIARRA', 'Fatou', 'F', '1995-11-02', '0101123403', 'Enseignante', 'Marcory', 'Zone 4', ['MUGEFCI', 70]],
  ['BAH', 'Mohamed', 'M', '2001-01-30', '0707123404', 'Étudiant', 'Abobo', 'Abobo Baoulé', null],
  ['SORO', 'Mariam', 'F', '1992-06-18', '0505123405', 'Coiffeuse', 'Treichville', 'Arras', ['NSIA Assurances', 80]],
  ['KONATÉ', 'Ibrahim', 'M', '1960-09-09', '0101123406', 'Retraité', 'Plateau', 'Plateau', ['Sanlam', 90]],
  ['LOUA', 'Flora', 'F', '1990-12-15', '0707123456', 'Agent de banque', 'Cocody', 'Riviera 2', ['AXA', 80]],
  ['OUATTARA', 'Jules', 'M', '1983-04-04', '0505123408', 'Comptable', 'Cocody', 'II Plateaux', ['Allianz', 70]],
  ['KOUAMÉ', 'Pascal', 'M', '1970-02-20', '0101123409', 'Commerçant', 'Adjamé', 'Williamsville', null],
  ['ASSI', 'Christelle', 'F', '1998-08-08', '0707123410', 'Infirmière', 'Port-Bouët', 'Vridi', ['SUNU Assurances', 80]],
  ['GBAGBO', 'Hervé', 'M', '1987-05-14', '0505123411', 'Mécanicien', 'Yopougon', 'Selmer', null],
  ['DIABATÉ', 'Kadiatou', 'F', '2015-10-01', '0101123412', 'Élève', 'Koumassi', 'Remblais', ['MUGEFCI', 70]],
  ['AKA', 'Bernadette', 'F', '1955-03-27', '0707123413', 'Ménagère', 'Bingerville', 'Centre', null],
  ['COULIBALY', 'Seydou', 'M', '1993-12-24', '0505123414', 'Informaticien', 'Cocody', 'Riviera Palmeraie', ['NSIA Assurances', 80]],
  ['YAPI', 'Sandrine', 'F', '1985-07-07', '0101123415', 'Secrétaire', 'Marcory', 'Biétry', ['Allianz', 80]],
  ['DOSSO', 'Lassina', 'M', '1968-11-11', '0707123416', 'Transporteur', 'Abobo', 'PK 18', null],
  ['N\'DRI', 'Éléonore', 'F', '2020-04-19', '0505123417', 'Enfant', 'Cocody', 'Angré', ['Sanlam', 90]],
  ['FOFANA', 'Adama', 'M', '1979-09-03', '0101123418', 'Électricien', 'Treichville', 'Belleville', null],
  ['TANOH', 'Grâce', 'F', '1996-01-21', '0707123419', 'Vendeuse', 'Yopougon', 'Sideci', null],
  ['KOUADIO', 'Arsène', 'M', '1990-06-06', '0505123420', 'Policier', 'Adjamé', '220 Logements', ['MUGEFCI', 70]],
]

// Rendez-vous du jour : [n° patient, n° médecin, heure, motif, statut]
const RDV_DU_JOUR: [number, number, string, string, RendezVous['statut']][] = [
  [1, 0, '08:30', 'Consultation de suivi', 'confirme'],
  [3, 2, '09:00', 'Contrôle médical', 'confirme'],
  [5, 2, '09:30', 'Suivi grossesse', 'a-venir'],
  [8, 3, '10:00', 'Douleur thoracique', 'a-venir'],
  [9, 0, '11:00', 'Suivi médical', 'a-venir'],
  [15, 1, '11:30', 'Consultation générale', 'a-venir'],
  [6, 4, '14:00', 'Toux persistante', 'a-venir'],
  [14, 3, '15:00', 'Contrôle tension', 'annule'],
]

// Tâche 3.1 : prestations et prix de départ (FCFA). Modifiables dans Paramètres.
// [id, nom, catégorie, prix, couverte par l'assurance]
const PRESTATIONS: [string, string, Prestation['categorie'], number, boolean][] = [
  ['consultation-generale', 'Consultation générale', 'consultation', 10000, true],
  ['consultation-specialiste', 'Consultation spécialiste', 'consultation', 15000, true],
  ['nfs', 'NFS', 'analyse', 5000, true],
  ['crp', 'CRP', 'analyse', 6000, true],
  ['goutte-epaisse', 'Goutte épaisse / TDR paludisme', 'analyse', 3000, true],
  ['glycemie', 'Glycémie', 'analyse', 2000, true],
  ['widal', 'Sérologie de Widal', 'analyse', 5000, true],
  ['ecbu', 'Analyse d\'urine (ECBU)', 'analyse', 6000, true],
  ['creatinine', 'Créatinine', 'analyse', 4000, true],
  ['transaminases', 'Transaminases', 'analyse', 6000, true],
  ['test-covid', 'Test COVID-19', 'analyse', 10000, true],
  ['radio-thorax', 'Radiographie thoracique', 'imagerie', 15000, true],
  ['echographie', 'Échographie', 'imagerie', 20000, true],
  ['ecg', 'ECG', 'imagerie', 10000, true],
  ['pansement', 'Pansement', 'soin', 3000, true],
  ['injection', 'Injection', 'soin', 2000, true],
  ['perfusion', 'Perfusion', 'soin', 10000, true],
  ['nebulisation', 'Nébulisation', 'soin', 5000, true],
  ['certificat', 'Certificat médical', 'autre', 5000, false],
]


/** "aaaa-mm-jj" du jour (heure locale) */
export function dateISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Toutes les données d'essai. Les rendez-vous sont placés le jour `aujourdhui`. */
export function genererDonneesTest(aujourdhui: Date): Document[] {
  const services: Service[] = SERVICES.map(([id, nom]) => ({ _id: `service:${id}`, type: 'service', nom }))

  const medecins: Medecin[] = MEDECINS.map(([titre, nom, prenoms, service, telephone, horaires]) => ({
    _id: `medecin:${slug(`${nom} ${prenoms}`)}`,
    type: 'medecin',
    titre,
    nom,
    prenoms,
    serviceId: `service:${service}`,
    telephone,
    horaires,
  }))

  const patients: Patient[] = PATIENTS.map(
    ([nom, prenoms, sexe, dateNaissance, telephone, profession, commune, quartier, assurance], i) => {
      const numero = numeroDossier(i + 1)
      return {
        _id: `patient:${numero}`,
        type: 'patient',
        numeroDossier: numero,
        nom,
        prenoms,
        sexe,
        dateNaissance,
        telephone,
        profession,
        commune,
        quartier,
        personneAPrevenir: { nom: `Proche de ${prenoms}`, telephone: `07070099${String(i + 1).padStart(2, '0')}` },
        // Avec assurance → carte ; sinon un patient sur deux a montré sa CNI, les autres rien.
        modeAdmission: assurance ? 'assurance' : i % 2 === 0 ? 'piece' : 'aucun',
        assurance: assurance ? { assureur: assurance[0], numeroCarte: `CARTE-${1000 + i + 1}`, taux: assurance[1] } : null,
        pieceIdentite: !assurance && i % 2 === 0 ? { type: 'CNI', numero: `CI00${1000 + i + 1}` } : null,
        creeLe: '2026-01-01T08:00:00.000Z',
        // Pour tester le contrôle de l'ordonnance (aide n° 2) : LOUA Flora est allergique à la pénicilline
        ...(nom === 'LOUA' ? { antecedents: 'Allergie à la pénicilline (urticaire).' } : {}),
      }
    },
  )

  const jour = dateISO(aujourdhui)
  const rendezVous: RendezVous[] = RDV_DU_JOUR.map(([numPatient, indexMedecin, heure, motif, statut]) => {
    const medecin = medecins[indexMedecin]
    return {
      _id: `rdv:${jour}T${heure}:${medecin._id}`,
      type: 'rendez-vous',
      patientId: `patient:${numeroDossier(numPatient)}`,
      medecinId: medecin._id,
      serviceId: medecin.serviceId,
      date: jour,
      heure,
      motif,
      statut,
    }
  })

  // File d'attente du jour : [n° patient, n° médecin, heure, RDV ?, motif, symptômes, statut, constantes]
  type LignePassage = [number, number, string, boolean, string, string[], Passage['statut'], Passage['constantes']]
  const PASSAGES: LignePassage[] = [
    [1, 0, '08:25', true, 'Consultation de suivi', ['Fatigue'], 'termine', { temperature: 36.8, tensionSystolique: 125, tensionDiastolique: 80, frequenceCardiaque: 76, poids: 68, taille: 165 }],
    [2, 1, '09:05', false, 'Douleur abdominale', ['Douleur abdominale', 'Nausées'], 'en-consultation', { temperature: 37.2, tensionSystolique: 130, tensionDiastolique: 85, frequenceCardiaque: 82, poids: 74, taille: 172 }],
    [3, 2, '09:10', true, 'Contrôle médical', [], 'en-attente', { temperature: 36.6, tensionSystolique: 118, tensionDiastolique: 76, frequenceCardiaque: 70, poids: 60, taille: 160 }],
    [4, 0, '09:15', false, 'Fièvre', ['Fièvre', 'Maux de tête', 'Courbatures'], 'en-attente', { temperature: 38.9, tensionSystolique: 120, tensionDiastolique: 80, frequenceCardiaque: 104, poids: 65, taille: 175 }],
    [7, 0, '09:20', false, 'Fièvre', ['Fièvre', 'Fatigue', 'Maux de tête'], 'en-attente', { temperature: 38.5, tensionSystolique: 120, tensionDiastolique: 80, frequenceCardiaque: 88, poids: 65, taille: 165 }],
    [18, 4, '09:25', false, 'Toux', ['Toux', 'Essoufflement'], 'en-attente', {}],
  ]
  const passages: Passage[] = PASSAGES.map(([numPatient, indexMedecin, heure, avecRendezVous, motif, symptomes, statut, constantes]) => {
    const medecin = medecins[indexMedecin]
    const numero = numeroDossier(numPatient)
    return {
      _id: `passage:${jour}T${heure}:${numero}`,
      type: 'passage',
      patientId: `patient:${numero}`,
      date: jour,
      heureArrivee: heure,
      avecRendezVous,
      motif,
      symptomes,
      serviceId: medecin.serviceId,
      medecinId: medecin._id,
      statut,
      constantes,
      consultation:
        statut === 'termine'
          ? {
              observations: 'Patiente en bon état général. Examen normal.',
              diagnostic: 'Asthénie passagère',
              examens: ['NFS'],
              traitement: [{ medicament: 'Vitamine C 500 mg', posologie: '1 comprimé par jour pendant 10 jours' }],
              recommandations: 'Repos, bien s\'hydrater.',
              clotureeLe: `${jour}T09:00:00.000Z`,
            }
          : undefined,
    }
  })

  // Quelques rendez-vous les jours suivants (pour l'agenda)
  const demain = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() + 1)
  const apresDemain = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() + 2)
  const RDV_A_VENIR: [Date, number, number, string, string][] = [
    [demain, 10, 0, '09:00', 'Contrôle'],
    [demain, 12, 2, '10:00', 'Consultation prénatale'],
    [apresDemain, 13, 1, '08:20', 'Bilan de santé'],
    [apresDemain, 16, 4, '14:30', 'Suivi asthme'],
  ]
  for (const [d, numPatient, indexMedecin, h, motif] of RDV_A_VENIR) {
    const medecin = medecins[indexMedecin]
    rendezVous.push({
      _id: `rdv:${dateISO(d)}T${h}:${medecin._id}`,
      type: 'rendez-vous',
      patientId: `patient:${numeroDossier(numPatient)}`,
      medecinId: medecin._id,
      serviceId: medecin.serviceId,
      date: dateISO(d),
      heure: h,
      motif,
      statut: 'a-venir',
    })
  }

  // Notifications d'exemple pour l'accueil (comme la maquette)
  const heureIso = (h: number, m: number) => new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate(), h, m).toISOString()
  const notifications: Notification[] = [
    { _id: `notif:${heureIso(9, 40)}:1`, type: 'notification', pour: 'accueil', de: 'Dr N\'GUESSAN Serge', genre: 'rdv-annule', message: 'Rendez-vous annulé : COULIBALY Seydou (MED-000014) à 15:00', lien: '/rendez-vous', creeLe: heureIso(9, 40), lue: false },
    { _id: `notif:${heureIso(9, 58)}:2`, type: 'notification', pour: 'accueil', de: 'Dr KONÉ Awa', genre: 'resultat', message: 'Résultat d\'examen disponible : KOFFI Aïssatou (MED-000001)', lien: '/patients/MED-000001', creeLe: heureIso(9, 58), lue: false },
    { _id: `notif:${heureIso(8, 5)}:3`, type: 'notification', pour: 'accueil', de: 'MEDIGEST', genre: 'agenda-modifie', message: 'Nouvel agenda médecin disponible : Dr BAMBA Ibrahim', lien: '/rendez-vous', creeLe: heureIso(8, 5), lue: true },
  ]

  const prestations: Prestation[] = PRESTATIONS.map(([id, nom, categorie, prix, couverte]) => ({ _id: `prestation:${id}`, type: 'prestation', nom, categorie, prix, couverte, actif: true }))
  const prParId = new Map(prestations.map((p) => [p._id, p]))

  // Consultations du matin déjà payées (sauf le dernier patient, qui doit encore payer)
  const actes: Acte[] = []
  const paiements: Paiement[] = []
  const modes: Paiement['mode'][] = ['especes', 'orange-money', 'especes', 'wave', 'especes']
  passages.forEach((pa, i) => {
    const patient = patients.find((p) => p._id === pa.patientId)!
    const [h, m] = pa.heureArrivee.split(':').map(Number)
    const quand = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate(), h, m + 2)
    const liste = [creerActe(prParId.get(prestationConsultation(pa.serviceId))!, pa, patient, 'Accueil', quand)]
    if (pa.consultation?.examens.includes('NFS')) liste.push(creerActe(prParId.get('prestation:nfs')!, pa, patient, 'Dr KONÉ Awa', new Date(quand.getTime() + 60000)))
    // Le patient en consultation a déjà payé une goutte épaisse (à faire au labo) et une injection (à faire par l'infirmier).
    if (pa.statut === 'en-consultation') {
      const med = medecins.find((m) => m._id === pa.medecinId)!
      const demandeur = `${med.titre} ${med.nom} ${med.prenoms}`
      liste.push(creerActe(prParId.get('prestation:goutte-epaisse')!, pa, patient, demandeur, new Date(quand.getTime() + 120000)))
      liste.push(creerActe(prParId.get('prestation:injection')!, pa, patient, demandeur, new Date(quand.getTime() + 180000)))
    }
    if (i === passages.length - 1) {
      actes.push(...liste)
      return
    }
    const mode = modes[i % modes.length]
    const total = liste.reduce((s, a) => s + a.partPatient, 0)
    const paiement = creerPaiement(liste, patient, {
      mode, recu: mode === 'especes' ? Math.ceil(total / 5000) * 5000 : undefined, reference: mode === 'especes' ? undefined : `TX${1000 + i}`,
      remise: 0, caissier: 'Aminata', numeroRecu: `REC-${String(i + 1).padStart(6, '0')}`,
    }, quand)
    paiements.push(paiement)
    actes.push(...liste.map((a) => {
      const fait = pa.statut === 'termine' && a.categorie !== 'consultation'
      const resultat = fait && a.prestationId === 'prestation:nfs'
        ? { texte: 'Globules blancs 12 400/mm³ (élevés), hémoglobine 12,1 g/dl, plaquettes 245 000/mm³', anormal: true, le: new Date(quand.getTime() + 3600000).toISOString(), par: 'Adjoua' }
        : undefined
      return { ...a, statut: 'paye' as const, paiementId: paiement._id, realise: fait ? true : undefined, resultat }
    }))
  })
  const droits: DroitsCaisse = { _id: 'parametre:droits-caisse', type: 'parametre', encaisser: true, annuler: false, remise: false }
  const compteurRecu: Compteur = { _id: 'compteur:recu', type: 'compteur', dernier: paiements.length }

  const assureurs: ListeAssureurs = { _id: 'parametre:assureurs', type: 'parametre', liste: ASSUREURS }

  const compteur: Compteur = { _id: 'compteur:dossier', type: 'compteur', dernier: patients.length }

  return [...services, ...medecins, ...patients, ...rendezVous, ...passages, ...notifications, ...prestations, ...actes, ...paiements, droits, compteurRecu, assureurs, compteur, ...comptesEssai(medecins)]
}
