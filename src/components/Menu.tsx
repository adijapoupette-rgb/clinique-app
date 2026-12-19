import { HeartPulse } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { MENU, PAGE_DECONNEXION } from '../menu'
import { peutVoir } from '../roles'
import { useUtilisateur } from '../utilisateur'

type Props = { ouvert: boolean; fermer: () => void }

export function Menu({ ouvert, fermer }: Props) {
  const { utilisateur, deconnecter } = useUtilisateur()
  const Deconnexion = PAGE_DECONNEXION.icone
  const entrees = MENU.filter((e) => utilisateur && peutVoir(utilisateur.role, e.chemin))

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
          {entrees.map(({ chemin, libelle, icone: Icone }) => (
            <li key={chemin}>
              <NavLink to={chemin} end={chemin === "/"} onClick={fermer}>
                <Icone size={22} />
                <span>{libelle}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button className="lien-menu" onClick={() => { fermer(); deconnecter() }}>
              <Deconnexion size={22} />
              <span>{PAGE_DECONNEXION.libelle}</span>
            </button>
          </li>
        </ul>
        <div className="menu-devise">Votre santé, notre priorité</div>
      </nav>
    </>
  )
}
