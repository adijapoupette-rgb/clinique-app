import { AlertTriangle, Bell, CalendarX2, CalendarPlus, CalendarClock, CheckCheck, FlaskConical, MessageSquare, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Carte, Chargement, Champ } from '../components/ui'
import { enregistrer, preparerBase } from '../db/base'
import { nomMedecin, useAnnuaire, useListe } from '../db/hooks'
import type { Destinataire, Notification } from '../db/types'
import { envoyerNotification, MESSAGES_RAPIDES, notificationsPour } from '../notifications'
import { useUtilisateur } from '../utilisateur'
import { heure } from '../utils/dates'
import { isoVersFr } from '../utils/texte'
import { dateISO } from '../db/donneesTest'

const ICONES: Record<Notification['genre'], typeof Bell> = {
  'rdv-annule': CalendarX2, 'rdv-nouveau': CalendarPlus, 'agenda-modifie': CalendarClock, resultat: FlaskConical, message: MessageSquare, conflit: AlertTriangle,
}

export function useMesNotifications() {
  const toutes = useListe<Notification>('notif')
  const { utilisateur } = useUtilisateur()
  return toutes === null ? null : notificationsPour(toutes, utilisateur)
}

export async function marquerLue(n: Notification) {
  if (n.lue) return
  const db = await preparerBase()
  const actuel = (await db.get(n._id)) as Notification
  await enregistrer(db, { ...actuel, lue: true })
}

const quand = (iso: string) => {
  const d = new Date(iso)
  return dateISO(d) === dateISO(new Date()) ? heure(d) : `${isoVersFr(dateISO(d))} ${heure(d)}`
}

/** Liste courte (tableau de bord) ou complète (page Notifications). */
export function ListeNotifications({ max }: { max?: number }) {
  const notifs = useMesNotifications()
  const naviguer = useNavigate()
  if (notifs === null) return <Chargement />
  const liste = max ? notifs.slice(0, max) : notifs
  if (liste.length === 0) return <p className="a-venir">Aucune notification.</p>
  return (
    <ul className="liste-notifs">
      {liste.map((n) => {
        const Icone = ICONES[n.genre]
        return (
          <li key={n._id} className={n.lue ? 'lue' : 'non-lue'}>
            <button onClick={async () => { await marquerLue(n); if (n.lien) naviguer(n.lien) }}>
              <span className="pastille-notif" aria-label={n.lue ? 'Lue' : 'Non lue'} />
              <Icone size={20} />
              <span className="notif-texte">
                {n.message}
                <small>{n.de}</small>
              </span>
              <span className="notif-heure">{quand(n.creeLe)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Tâche 2.6 : envoyer un message (médecin → accueil, accueil → un médecin). */
export function EnvoyerMessage() {
  const { utilisateur } = useUtilisateur()
  const annuaire = useAnnuaire()
  const estMedecin = utilisateur?.role === 'medecin'
  const [pour, setPour] = useState<Destinataire | ''>(estMedecin ? 'accueil' : '')
  const [texte, setTexte] = useState('')
  const [envoye, setEnvoye] = useState(false)

  async function envoyer() {
    if (!pour || !texte.trim()) return
    const genre = texte.startsWith('Résultat d\'examen') ? 'resultat' : 'message'
    await envoyerNotification({ pour, de: utilisateur!.nom, genre, message: texte.trim() })
    setTexte('')
    setEnvoye(true)
  }

  return (
    <Carte titre={estMedecin ? 'Message à l\'accueil' : 'Message à un médecin'} icone={Send}>
      {!estMedecin && (
        <Champ libelle="Pour">
          <select value={pour} onChange={(e) => { setPour(e.target.value as Destinataire); setEnvoye(false) }}>
            <option value="">— Choisir le médecin —</option>
            {annuaire.medecins.map((m) => <option key={m._id} value={m._id}>{nomMedecin(m)}</option>)}
          </select>
        </Champ>
      )}
      {estMedecin && (
        <div className="pastilles petites">
          {MESSAGES_RAPIDES.map((m) => <button type="button" key={m} onClick={() => { setTexte(m); setEnvoye(false) }}>{m.replace(/ : $/, '…')}</button>)}
        </div>
      )}
      <Champ libelle="Message">
        <textarea rows={2} value={texte} onChange={(e) => { setTexte(e.target.value); setEnvoye(false) }} />
      </Champ>
      <div className="barre-boutons gauche">
        <button className="bouton bouton-primaire" onClick={envoyer} disabled={!pour || !texte.trim()}><Send size={18} /> Envoyer</button>
        {envoye && <span className="message-ok">Message envoyé.</span>}
      </div>
    </Carte>
  )
}

export function NotificationsPage() {
  const notifs = useMesNotifications()
  async function toutLire() {
    for (const n of notifs ?? []) await marquerLue(n)
  }
  return (
    <div className="grille-tableau">
      <Carte
        titre="Notifications"
        icone={Bell}
        actions={<button className="bouton bouton-secondaire petit" onClick={toutLire}><CheckCheck size={16} /> Tout marquer comme lu</button>}
      >
        <ListeNotifications />
      </Carte>
      <EnvoyerMessage />
    </div>
  )
}

/** Cloche de la barre du haut, avec le nombre de notifications non lues. */
export function Cloche() {
  const notifs = useMesNotifications()
  const n = notifs?.filter((x) => !x.lue).length ?? 0
  return (
    <Link to="/notifications" className="cloche" aria-label={n ? `Notifications : ${n} non lue(s)` : 'Notifications'}>
      <Bell size={26} />
      {n > 0 && <span className="pastille">{n}</span>}
    </Link>
  )
}
