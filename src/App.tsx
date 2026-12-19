import { Lock } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { BarreDuHaut } from './components/BarreDuHaut'
import { Menu } from './components/Menu'
import { MENU } from './menu'
import { ChoixUtilisateur } from './pages/ChoixUtilisateur'
import { PageVide } from './pages/PageVide'
import { Parametres } from './pages/Parametres'
import { peutVoir } from './roles'
import { FournisseurUtilisateur, useUtilisateur } from './utilisateur'

const PAGES_SPECIALES: Record<string, ReactNode> = {
  '/parametres': <Parametres />,
}

/** Affiche la page seulement si le rôle y a droit. */
function Protegee({ chemin, children }: { chemin: string; children: ReactNode }) {
  const { utilisateur } = useUtilisateur()
  if (utilisateur && peutVoir(utilisateur.role, chemin)) return <>{children}</>
  return <PageVide titre="Accès non autorisé" icone={Lock} description="Ton rôle ne permet pas d'ouvrir cette page. Utilise le menu à gauche." />
}

export function Cadre() {
  const { utilisateur } = useUtilisateur()
  const [menuOuvert, setMenuOuvert] = useState(false)

  if (!utilisateur) return <ChoixUtilisateur />

  return (
    <div className="cadre">
      <Menu ouvert={menuOuvert} fermer={() => setMenuOuvert(false)} />
      <div className="contenu">
        <BarreDuHaut ouvrirMenu={() => setMenuOuvert(true)} />
        <main>
          <Routes>
            {MENU.map((e) => (
              <Route
                key={e.chemin}
                path={e.chemin}
                element={
                  <Protegee chemin={e.chemin}>
                    {PAGES_SPECIALES[e.chemin] ?? <PageVide titre={e.libelle} icone={e.icone} description={e.description} />}
                  </Protegee>
                }
              />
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
