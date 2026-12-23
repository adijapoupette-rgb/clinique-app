import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// Une page dit ici qu'elle contient une saisie pas encore enregistrée.
let saisieEnCours = false

/** À appeler dans un formulaire : « Retour » demande alors confirmation avant de perdre la saisie. */
export function useSaisieEnCours(enCours: boolean) {
  useEffect(() => {
    saisieEnCours = enCours
    return () => { saisieEnCours = false }
  }, [enCours])
}

/** Gros bouton « Retour » en haut de chaque page (sauf l'accueil) : revient à la page d'avant. */
export function BoutonRetour() {
  const { pathname, key } = useLocation()
  const naviguer = useNavigate()
  if (pathname === '/') return null

  function retour() {
    if (saisieEnCours && !window.confirm('Ce que tu as saisi n\'est pas enregistré. Quitter cette page quand même ?')) return
    // « default » = première page ouverte : il n'y a pas de page d'avant, on va à l'accueil
    if (key === 'default') naviguer('/')
    else naviguer(-1)
  }

  return (
    <button type="button" className="bouton bouton-primaire bouton-retour-page ne-pas-imprimer" onClick={retour}>
      <ArrowLeft size={24} /> Retour
    </button>
  )
}
