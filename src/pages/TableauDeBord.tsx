import { BarChart3, Bell, CalendarCheck, CalendarDays, CalendarPlus, FileText, FolderOpen, Footprints, Search, Settings, Star, UserPlus, Users, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Carte, Chargement } from '../components/ui'
import { dateISO } from '../db/donneesTest'
import { useAnnuaire, useListe } from '../db/hooks'
import type { Passage, RendezVous } from '../db/types'
import { compteursDuJour } from '../passages'
import { libelleRole, peutVoir } from '../roles'
import { useUtilisateur } from '../utilisateur'
import { TableauFile } from './FileAttente'
import { ListeNotifications } from './NotificationsPage'

const LIBELLE_RDV: Record<RendezVous['statut'], string> = { confirme: 'Confirmé', 'a-venir': 'À venir', annule: 'Annulé' }

/** Tâche 1.9 : tableau de bord de l'accueil (maquette accueil.png). */
export function TableauDeBordAccueil() {
  const passages = useListe<Passage>('passage')
  const { utilisateur } = useUtilisateur()
  const jour = dateISO(new Date())
  const c = passages ? compteursDuJour(passages, jour) : null

  const actions = [
    { titre: 'Patient', sous: 'avec rendez-vous', bouton: 'Accueillir', vers: '/rendez-vous', icone: CalendarCheck, couleur: 'bleu' },
    { titre: 'Patient', sous: 'sans rendez-vous', bouton: 'Enregistrer', vers: '/patients', icone: UserPlus, couleur: 'vert' },
    { titre: 'Rechercher', sous: 'un patient', bouton: 'Rechercher', vers: '/patients', icone: Search, couleur: 'violet' },
    { titre: 'Programmer', sous: 'un rendez-vous', bouton: 'Prendre RDV', vers: '/rendez-vous', icone: CalendarPlus, couleur: 'orange' },
  ]
  const raccourcis = [
    { libelle: 'Nouveau patient', vers: '/patients/nouveau', icone: UserPlus },
    { libelle: 'Gérer les RDV', vers: '/rendez-vous', icone: CalendarDays },
    { libelle: 'Dossiers patients', vers: '/dossiers', icone: FolderOpen },
    { libelle: 'Facturation', vers: '/facturation', icone: FileText },
    { libelle: 'Rapports', vers: '/rapports', icone: BarChart3 },
    { libelle: 'Paramètres', vers: '/parametres', icone: Settings },
  ].filter((r) => utilisateur && peutVoir(utilisateur, r.vers))

  return (
    <div className="tableau-de-bord">
      <section className="bandeau-bienvenue">
        <div>
          <h1>Bonjour,<br />Bienvenue sur MEDIGEST</h1>
          <p>{utilisateur ? libelleRole(utilisateur.role) : 'Accueil'} – Coordination des patients et rendez-vous</p>
        </div>
        <p className="devise">Ensemble pour une meilleure santé</p>
      </section>

      <div className="ligne-actions">
        <div className="cartes-action">
          {actions.map(({ titre, sous, bouton, vers, icone: Icone, couleur }) => (
            <Link key={bouton} to={vers} className={`carte-action fond-${couleur}`}>
              <span className="ca-haut">
                <Icone size={40} />
                <span><strong>{titre}</strong><br />{sous}</span>
              </span>
              <span className="ca-bouton">{bouton} ›</span>
            </Link>
          ))}
        </div>
        <div className="compteurs">
          <div className="compteur c-bleu"><Users size={30} /><strong>{c?.arrivees ?? '…'}</strong><span>Arrivées<br /><small>du jour</small></span></div>
          <div className="compteur c-vert"><CalendarCheck size={30} /><strong>{c?.avecRdv ?? '…'}</strong><span>Avec RDV</span></div>
          <div className="compteur c-orange"><Footprints size={30} /><strong>{c?.sansRdv ?? '…'}</strong><span>Sans RDV</span></div>
        </div>
      </div>

      <div className="grille-tableau">
        <div className="pile">
          <TableauFile compact />
          <Carte titre="Raccourcis" icone={Zap}>
            <div className="raccourcis">
              {raccourcis.map(({ libelle, vers, icone: Icone }) => (
                <Link key={vers} to={vers}><Icone size={32} /> {libelle}</Link>
              ))}
            </div>
          </Carte>
        </div>
        <div className="pile">
          <RendezVousDuJour />
          <Carte titre="Notifications récentes" icone={Bell} actions={<Link to="/notifications">Voir tout ›</Link>}>
            <ListeNotifications max={4} />
          </Carte>
        </div>
      </div>
    </div>
  )
}

/** Liste des rendez-vous du jour (pour un médecin, seulement les siens). */
export function RendezVousDuJour({ medecinId, titre = 'Rendez-vous à venir' }: { medecinId?: string; titre?: string }) {
  const rdvs = useListe<RendezVous>('rdv')
  const annuaire = useAnnuaire()
  if (rdvs === null || !annuaire.pret) return <Chargement />
  const jour = dateISO(new Date())
  const liste = rdvs.filter((r) => r.date === jour && (!medecinId || r.medecinId === medecinId)).sort((a, b) => a.heure.localeCompare(b.heure))
  return (
    <Carte titre={titre} icone={Star} className="carte-rdv" actions={<Link to="/rendez-vous">Voir tout ›</Link>}>
      {liste.length === 0 ? (
        <p className="a-venir">Aucun rendez-vous aujourd'hui.</p>
      ) : (
        <ul className="liste-rdv">
          {liste.map((r) => {
            const p = annuaire.patient.get(r.patientId)
            return (
              <li key={r._id}>
                <span className="rdv-heure">{r.heure}</span>
                <span className="rdv-qui">
                  <Link to={`/patients/${p?.numeroDossier}`}><strong>{p?.nom} {p?.prenoms}</strong></Link>
                  <small>{r.motif}{!medecinId && ` — ${annuaire.service.get(r.serviceId)?.nom}`}</small>
                </span>
                <span className={`badge badge-rdv-${r.statut}`}>{LIBELLE_RDV[r.statut]}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Carte>
  )
}

/** Tableau de bord de l'administrateur : la gestion seulement (ni patients, ni file, ni médical). */
export function TableauDeBordAdmin() {
  const passages = useListe<Passage>('passage')
  const c = passages ? compteursDuJour(passages, dateISO(new Date())) : null
  const raccourcis = [
    { libelle: 'Caisse et reçus', vers: '/facturation', icone: FileText },
    { libelle: 'Clôture de caisse', vers: '/facturation/cloture', icone: CalendarCheck },
    { libelle: 'Rapports et recettes', vers: '/rapports', icone: BarChart3 },
    { libelle: 'Paramètres (comptes, médecins, prix)', vers: '/parametres', icone: Settings },
  ]
  return (
    <div className="tableau-de-bord">
      <section className="bandeau-bienvenue">
        <div>
          <h1>Bonjour,<br />Bienvenue sur MEDIGEST</h1>
          <p>Administrateur – Gestion de la clinique</p>
        </div>
        <p className="devise">Ensemble pour une meilleure santé</p>
      </section>
      <div className="compteurs">
        <div className="compteur c-bleu"><Users size={30} /><strong>{c?.arrivees ?? '…'}</strong><span>Arrivées<br /><small>du jour</small></span></div>
        <div className="compteur c-vert"><CalendarCheck size={30} /><strong>{c?.avecRdv ?? '…'}</strong><span>Avec RDV</span></div>
        <div className="compteur c-orange"><Footprints size={30} /><strong>{c?.sansRdv ?? '…'}</strong><span>Sans RDV</span></div>
      </div>
      <div className="grille-tableau">
        <Carte titre="Raccourcis" icone={Zap}>
          <div className="raccourcis">
            {raccourcis.map(({ libelle, vers, icone: Icone }) => (
              <Link key={vers} to={vers}><Icone size={32} /> {libelle}</Link>
            ))}
          </div>
        </Carte>
        <Carte titre="Notifications récentes" icone={Bell} actions={<Link to="/notifications">Voir tout ›</Link>}>
          <ListeNotifications max={4} />
        </Carte>
      </div>
    </div>
  )
}
