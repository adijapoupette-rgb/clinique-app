// Données FICTIVES pour tester l'app. Aucun vrai patient ici.
import { numeroDossier } from './numeroDossier'
import type { Compteur, Document, Medecin, Patient, RendezVous, Service } from './types'

export const ASSUREURS = ['Allianz', 'NSIA Assurances', 'MUGEFCI', 'Sanlam', 'AXA', 'SUNU Assurances']

const SERVICES: [string, string][] = [
  ['medecine-generale', 'Médecine générale'],
  ['gynecologie', 'Gynécologie'],
  ['cardiologie', 'Cardiologie'],
  ['pneumologie', 'Pneumologie'],
]

// [titre, nom, prénoms, service, téléphone]
const MEDECINS: [string, string, string, string, string][] = [
  ['Dr', 'KONÉ', 'Awa', 'medecine-generale', '0707000101'],
  ['Dr', 'YAO', 'Kouassi Jean', 'medecine-generale', '0505000102'],
  ['Dr', 'TOURÉ', 'Mariam', 'gynecologie', '0101000103'],
  ['Dr', 'N\'GUESSAN', 'Serge', 'cardiologie', '0707000104'],
  ['Dr', 'BAMBA', 'Ibrahim', 'pneumologie', '0505000105'],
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

function slug(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** "aaaa-mm-jj" du jour (heure locale) */
export function dateISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Toutes les données d'essai. Les rendez-vous sont placés le jour `aujourdhui`. */
export function genererDonneesTest(aujourdhui: Date): Document[] {
  const services: Service[] = SERVICES.map(([id, nom]) => ({ _id: `service:${id}`, type: 'service', nom }))

  const medecins: Medecin[] = MEDECINS.map(([titre, nom, prenoms, service, telephone]) => ({
    _id: `medecin:${slug(`${nom} ${prenoms}`)}`,
    type: 'medecin',
    titre,
    nom,
    prenoms,
    serviceId: `service:${service}`,
    telephone,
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
        assurance: assurance ? { assureur: assurance[0], numeroCarte: `CARTE-${1000 + i + 1}`, taux: assurance[1] } : null,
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

  const compteur: Compteur = { _id: 'compteur:dossier', type: 'compteur', dernier: patients.length }

  return [...services, ...medecins, ...patients, ...rendezVous, compteur]
}
