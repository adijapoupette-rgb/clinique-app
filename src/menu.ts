import {
  BedDouble, Calendar, FileText, FlaskConical, FolderOpen, Home, BarChart3,
  LogOut, Microscope, Pill, Settings, Stethoscope, Syringe, User, Users, type LucideIcon,
} from 'lucide-react'

export type EntreeMenu = {
  chemin: string
  libelle: string
  icone: LucideIcon
  /** Ce que la page contiendra plus tard (affiché tant qu'elle est vide). */
  description: string
}

// Toutes les entrées des maquettes (accueil + médecin), plus laboratoire et soins.
// Chaque rôle n'en voit qu'une partie : voir src/roles.ts.
export const MENU: EntreeMenu[] = [
  { chemin: '/', libelle: 'Accueil', icone: Home, description: 'Tableau de bord : grandes cartes d\'action, compteurs du jour, file d\'attente, rendez-vous à venir et notifications.' },
  { chemin: '/patients', libelle: 'Patients', icone: User, description: 'Rechercher un patient (téléphone, nom, n° de dossier) et créer un nouveau patient sans doublon.' },
  { chemin: '/rendez-vous', libelle: 'Rendez-vous', icone: Calendar, description: 'Programmer un rendez-vous selon les disponibilités des médecins et voir l\'agenda du jour.' },
  { chemin: '/file-attente', libelle: 'File d\'attente', icone: Users, description: 'Patients en attente et en consultation, avec filtre par service.' },
  { chemin: '/consultations', libelle: 'Consultations', icone: Stethoscope, description: 'Espace du médecin : constantes, symptômes, examen clinique, diagnostic, traitement.' },
  { chemin: '/examens', libelle: 'Examens', icone: FlaskConical, description: 'Examens biologiques et radiologiques demandés et leurs résultats.' },
  { chemin: '/laboratoire', libelle: 'Laboratoire', icone: Microscope, description: 'Examens payés à faire et saisie des résultats.' },
  { chemin: '/soins', libelle: 'Soins', icone: Syringe, description: 'Soins payés à faire.' },
  { chemin: '/ordonnances', libelle: 'Ordonnances', icone: Pill, description: 'Ordonnances à imprimer ou à envoyer par WhatsApp.' },
  { chemin: '/hospitalisations', libelle: 'Hospitalisations', icone: BedDouble, description: 'Suivi des patients hospitalisés (plus tard).' },
  { chemin: '/dossiers', libelle: 'Dossiers', icone: FolderOpen, description: 'Dossiers des patients : antécédents, examens, ordonnances, suivi des visites.' },
  { chemin: '/facturation', libelle: 'Facturation', icone: FileText, description: 'Caisse : paiements, part patient et part assureur, reçus.' },
  { chemin: '/rapports', libelle: 'Rapports', icone: BarChart3, description: 'Recettes du jour pour l\'administrateur : par mode de paiement, par prestation, par caissier, clôture de caisse.' },
  { chemin: '/parametres', libelle: 'Paramètres', icone: Settings, description: 'Services, médecins, assureurs, prestations et prix.' },
]

export const PAGE_DECONNEXION = { chemin: '/deconnexion', libelle: 'Déconnexion', icone: LogOut }
