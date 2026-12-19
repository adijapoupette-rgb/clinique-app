import { useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { BarreDuHaut } from './components/BarreDuHaut'
import { Menu } from './components/Menu'
import { MENU, PAGE_DECONNEXION } from './menu'
import { PageVide } from './pages/PageVide'
import { Parametres } from './pages/Parametres'

export function Cadre() {
  const [menuOuvert, setMenuOuvert] = useState(false)
  return (
    <div className="cadre">
      <Menu ouvert={menuOuvert} fermer={() => setMenuOuvert(false)} />
      <div className="contenu">
        <BarreDuHaut ouvrirMenu={() => setMenuOuvert(true)} />
        <main>
          <Routes>
            {MENU.filter((e) => e.chemin !== '/parametres').map((e) => (
              <Route key={e.chemin} path={e.chemin} element={<PageVide titre={e.libelle} icone={e.icone} description={e.description} />} />
            ))}
            <Route path="/parametres" element={<Parametres />} />
            <Route
              path={PAGE_DECONNEXION.chemin}
              element={<PageVide titre="Déconnexion" icone={PAGE_DECONNEXION.icone} description="Changer d'utilisateur (choix du rôle à la tâche 1.2, code PIN à la tâche 4.3)." />}
            />
            <Route path="*" element={<PageVide titre="Page introuvable" icone={PAGE_DECONNEXION.icone} description="Utilise le menu à gauche." />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// HashRouter (#/patients) : marche sur GitHub Pages et hors ligne sans réglage serveur.
export default function App() {
  return (
    <HashRouter>
      <Cadre />
    </HashRouter>
  )
}
