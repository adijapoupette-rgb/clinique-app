import { HeartPulse } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { MENU, PAGE_DECONNEXION } from '../menu'

type Props = { ouvert: boolean; fermer: () => void }

export function Menu({ ouvert, fermer }: Props) {
  const Deconnexion = PAGE_DECONNEXION.icone
  return (
    <>
      {ouvert && <div className="voile" onClick={fermer} />}
      <nav className={`menu ${ouvert ? 'menu-ouvert' : ''}`} aria-label="Menu principal">
        <div className="logo">
          <HeartPulse size={48} strokeWidth={1.8} />
          <div className="logo-nom">MEDIGEST</div>
          <div className="logo-sous-titre">Gestion médicale intelligente</div>
        </div>
        <ul>
          {MENU.map(({ chemin, libelle, icone: Icone }) => (
            <li key={chemin}>
              <NavLink to={chemin} end onClick={fermer}>
                <Icone size={22} />
                <span>{libelle}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <NavLink to={PAGE_DECONNEXION.chemin} onClick={fermer}>
              <Deconnexion size={22} />
              <span>{PAGE_DECONNEXION.libelle}</span>
            </NavLink>
          </li>
        </ul>
        <div className="menu-devise">Votre santé, notre priorité</div>
      </nav>
    </>
  )
}
