import { Bell, CalendarDays, ChevronDown, CircleUserRound, Menu as IconeMenu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { dateLongue, heure } from '../utils/dates'

type Props = { ouvrirMenu: () => void }

export function BarreDuHaut({ ouvrirMenu }: Props) {
  const [maintenant, setMaintenant] = useState(() => new Date())

  // L'heure se met à jour toutes les 15 secondes.
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), 15_000)
    return () => clearInterval(minuterie)
  }, [])

  const notificationsNonLues = 0 // les vraies notifications arrivent à la tâche 2.6

  return (
    <header className="barre-haut">
      <button className="bouton-menu" onClick={ouvrirMenu} aria-label="Ouvrir le menu">
        <IconeMenu size={26} />
      </button>
      <div className="date-heure">
        <CalendarDays size={26} className="icone-bleue" />
        <span className="date">{dateLongue(maintenant)}</span>
        <span className="separateur">|</span>
        <span>{heure(maintenant)}</span>
      </div>
      <div className="barre-droite">
        <button className="cloche" aria-label="Notifications">
          <Bell size={26} />
          {notificationsNonLues > 0 && <span className="pastille">{notificationsNonLues}</span>}
        </button>
        <div className="utilisateur">
          <CircleUserRound size={38} className="icone-bleue" />
          <span className="utilisateur-nom">Agent d'accueil</span>
          <ChevronDown size={18} />
        </div>
      </div>
    </header>
  )
}
