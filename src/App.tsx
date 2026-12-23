import { Lock } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { BarreDuHaut } from './components/BarreDuHaut'
import { BoutonRetour } from './components/BoutonRetour'
import { Menu } from './components/Menu'
import { MENU } from './menu'
import { ChoixUtilisateur } from './pages/ChoixUtilisateur'
import { ConsultationPage } from './pages/ConsultationPage'
import { ConstantesPassage } from './pages/ConstantesPassage'
import { EspaceMedecin } from './pages/EspaceMedecin'
import { FileAttente } from './pages/FileAttente'
import { FormulairePatientPage } from './pages/FichePatientFormulaire'
import { ListeConsultations, ListeExamens, ListeOrdonnances } from './pages/Listes'
import { EspaceInfirmier, EspaceLaboratoire, EspaceSoins } from './pages/Laboratoire'
import { NotificationsPage } from './pages/NotificationsPage'
import { NouveauRendezVous, PageRendezVous } from './pages/RendezVousPages'
import { OrdonnancePage } from './pages/OrdonnancePage'
import { PageVide } from './pages/PageVide'
import { Parametres } from './pages/Parametres'
import { FichePatient } from './pages/patient/FichePatient'
import { NouveauPassage } from './pages/patient/NouveauPassage'
import { ReunirDossiers } from './pages/patient/ReunirDossiers'
import { RecherchePatients } from './pages/RecherchePatients'
import { RelaisEcran } from './pages/RelaisEcran'
import { RelierAppareil } from './pages/RelierAppareil'
import { Cloture } from './pages/caisse/Cloture'
import { Encaisser } from './pages/caisse/Encaisser'
import { Facturation } from './pages/caisse/Facturation'
import { Rapports } from './pages/caisse/Rapports'
import { Recu } from './pages/caisse/Recu'
import { TableauDeBordAccueil, TableauDeBordAdmin } from './pages/TableauDeBord'
import { peutVoir } from './roles'
import { FournisseurUtilisateur, useUtilisateur } from './utilisateur'

/** Affiche la page seulement si le rôle y a droit. */
function Protegee({ children }: { children: ReactNode }) {
  const { utilisateur } = useUtilisateur()
  const { pathname } = useLocation()
  if (utilisateur && peutVoir(utilisateur, pathname)) return <>{children}</>
  return <PageVide titre="Accès non autorisé" icone={Lock} description="Ton rôle ne permet pas d'ouvrir cette page. Utilise le menu à gauche." />
}

/** La page d'accueil dépend du rôle choisi à la connexion. */
function Accueil() {
  const { utilisateur } = useUtilisateur()
  switch (utilisateur?.role) {
    case 'medecin': return <EspaceMedecin />
    case 'laboratoire': return <EspaceLaboratoire />
    case 'infirmier': return <EspaceInfirmier />
    case 'proprietaire': return <TableauDeBordAdmin />
    default: return <TableauDeBordAccueil />
  }
}

// Pages qui ont déjà un vrai contenu. Les autres entrées du menu affichent une page « à venir ».
const PAGES: Record<string, ReactNode> = {
  '/': <Accueil />,
  '/patients': <RecherchePatients />,
  '/patients/nouveau': <FormulairePatientPage />,
  '/patients/:numero': <FichePatient />,
  '/patients/:numero/modifier': <FormulairePatientPage />,
  '/patients/:numero/passage': <NouveauPassage />,
  '/patients/:numero/fusionner': <ReunirDossiers />,
  '/patients/:numero/passage/:type': <NouveauPassage />,
  '/rendez-vous': <PageRendezVous />,
  '/rendez-vous/nouveau': <NouveauRendezVous />,
  '/notifications': <NotificationsPage />,
  '/file-attente': <FileAttente />,
  '/file-attente/:id/constantes': <ConstantesPassage />,
  '/consultations': <ListeConsultations />,
  '/consultations/:id': <ConsultationPage />,
  '/examens': <ListeExamens />,
  '/ordonnances': <ListeOrdonnances />,
  '/ordonnances/:id': <OrdonnancePage />,
  '/dossiers': <RecherchePatients titre="Dossiers" />,
  '/parametres': <Parametres />,
  '/facturation': <Facturation />,
  '/facturation/encaisser/:numero': <Encaisser />,
  '/facturation/recu/:id': <Recu />,
  '/facturation/cloture': <Cloture />,
  '/rapports': <Rapports />,
  '/laboratoire': <EspaceLaboratoire />,
  '/soins': <EspaceSoins />,
}

export function Cadre() {
  const { utilisateur } = useUtilisateur()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const { pathname } = useLocation()

  // Relais Wi-Fi : ces deux écrans s'ouvrent sans se connecter (appareil neuf, écran du PC relais).
  if (pathname === '/relier') return <RelierAppareil />
  if (pathname === '/relais-ecran') return <RelaisEcran />
  if (!utilisateur) return <ChoixUtilisateur />

  return (
    <div className="cadre">
      <Menu ouvert={menuOuvert} fermer={() => setMenuOuvert(false)} />
      <div className="contenu">
        <BarreDuHaut ouvrirMenu={() => setMenuOuvert(true)} />
        <main>
          <BoutonRetour />
          <Routes>
            {Object.entries(PAGES).map(([chemin, page]) => (
              <Route key={chemin} path={chemin} element={<Protegee>{page}</Protegee>} />
            ))}
            {MENU.filter((e) => !PAGES[e.chemin]).map((e) => (
              <Route key={e.chemin} path={e.chemin} element={<Protegee><PageVide titre={e.libelle} icone={e.icone} description={e.description} /></Protegee>} />
            ))}
            <Route path="*" element={<PageVide titre="Page introuvable" icone={Lock} description="Utilise le menu à gauche." />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// HashRouter (#/patients) : marche sur GitHub Pages et hors ligne sans réglage serveur.
export default function App() {
  return (
    <FournisseurUtilisateur>
      <HashRouter>
        <Cadre />
      </HashRouter>
    </FournisseurUtilisateur>
  )
}
