import { CalendarDays, CircleUserRound, Menu as IconeMenu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloche } from '../pages/NotificationsPage'
import { useEtatsSynchro, VoyantCible } from './ParametresAppareils'
import { aRole, libelleRoles, rolesDe } from '../roles'
import { useUtilisateur } from '../utilisateur'
import { dateLongue, heure } from '../utils/dates'

type Props = { ouvrirMenu: () => void }

export function BarreDuHaut({ ouvrirMenu }: Props) {
  const { utilisateur } = useUtilisateur()
  const relais = useEtatsSynchro().relais
  const [maintenant, setMaintenant] = useState(() => new Date())

  // L'heure se met à jour toutes les 15 secondes.
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), 15_000)
    return () => clearInterval(minuterie)
  }, [])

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
        {relais.etat !== 'arrete' && (aRole(utilisateur, 'proprietaire') ? <Link to="/parametres" className="lien-voyant"><VoyantCible etat={relais.etat} /></Link> : <VoyantCible etat={relais.etat} />)}
        <Cloche />
        <div className="utilisateur">
          <CircleUserRound size={38} className="icone-bleue" />
          <span className="utilisateur-nom">
            {utilisateur?.nom}
            {utilisateur && <small>{libelleRoles(rolesDe(utilisateur))}</small>}
          </span>
        </div>
      </div>
    </header>
  )
}
