import { CalendarDays, CircleUserRound, KeyRound, Menu as IconeMenu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloche } from '../pages/NotificationsPage'
import { FormulaireNouveauCode } from './ChangerCode'
import { useEtatsSynchro, VoyantCible } from './ParametresAppareils'
import { aRole, libelleRoles, rolesDe } from '../roles'
import { useUtilisateur } from '../utilisateur'
import { dateLongue, heure } from '../utils/dates'

type Props = { ouvrirMenu: () => void }

export function BarreDuHaut({ ouvrirMenu }: Props) {
  const { utilisateur } = useUtilisateur()
  const relais = useEtatsSynchro().relais
  const [maintenant, setMaintenant] = useState(() => new Date())
  const [monCode, setMonCode] = useState<'ferme' | 'ouvert' | 'fait'>('ferme')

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
          {utilisateur?.compteId && (
            <button className="bouton-mon-code" onClick={() => setMonCode('ouvert')} title="Changer mon code PIN" aria-label="Changer mon code PIN">
              <KeyRound size={20} />
            </button>
          )}
        </div>
      </div>
      {monCode !== 'ferme' && utilisateur?.compteId && (
        <div className="fond-fenetre" role="dialog" aria-label="Changer mon code">
          <div className="fenetre">
            <button className="fermer-fenetre" onClick={() => setMonCode('ferme')} aria-label="Fermer"><X size={22} /></button>
            <h2><KeyRound size={22} /> Changer mon code</h2>
            {monCode === 'fait' ? (
              <>
                <p className="message-ok">Ton nouveau code est enregistré. Garde-le pour toi.</p>
                <button className="bouton bouton-primaire" onClick={() => setMonCode('ferme')}>Fermer</button>
              </>
            ) : (
              <FormulaireNouveauCode compteId={utilisateur.compteId} fini={() => setMonCode('fait')} />
            )}
          </div>
        </div>
      )}
    </header>
  )
}
