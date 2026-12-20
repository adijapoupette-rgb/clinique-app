import { FolderOpen, Search, UserPlus, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Carte, Chargement } from '../components/ui'
import { useListe } from '../db/hooks'
import type { Patient } from '../db/types'
import { rechercherPatients } from '../patients'
import { rechercheProche } from '../ressemblance'
import { peutFaire } from '../roles'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'
import { formaterTelephone } from '../utils/texte'

/** Tâche 1.3 : rechercher un patient par téléphone, nom ou n° de dossier. */
export function RecherchePatients({ titre = 'Patients' }: { titre?: string }) {
  const patients = useListe<Patient>('patient')
  const [requete, setRequete] = useState('')
  const naviguer = useNavigate()
  // Seule l'accueil crée des patients ; les autres cherchent et consultent.
  const peutCreer = peutFaire(useUtilisateur().utilisateur, 'creerPatient')
  const resultats = patients ? rechercherPatients(patients, requete) : []
  const affiches = requete.trim() ? resultats : (patients ?? []).slice(-10).reverse()
  // Aide : patients dont le nom s'écrit autrement (« Kwasi » → KOUASSI)
  const proches = patients && requete.trim() ? rechercheProche(patients, requete).filter((p) => !resultats.includes(p)) : []

  return (
    <Carte
      titre={titre}
      icone={titre === 'Dossiers' ? FolderOpen : User}
      actions={
        peutCreer && <Link className="bouton bouton-vert" to={`/patients/nouveau${requete ? `?q=${encodeURIComponent(requete)}` : ''}`}>
          <UserPlus size={20} /> Nouveau patient
        </Link>
      }
    >
      <div className="barre-recherche">
        <Search size={24} />
        <input
          autoFocus
          type="search"
          placeholder="Téléphone, nom ou n° de dossier…"
          value={requete}
          onChange={(e) => setRequete(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && resultats.length === 1 && naviguer(`/patients/${resultats[0].numeroDossier}`)}
          aria-label="Rechercher un patient"
        />
      </div>
      {peutCreer && <p className="a-venir">Cherche toujours le patient avant d'en créer un nouveau, pour éviter les doublons.</p>}

      {patients === null ? (
        <Chargement />
      ) : (
        <>
          {!requete.trim() && <h3 className="sous-titre">Derniers dossiers</h3>}
          {requete.trim() && resultats.length === 0 && proches.length === 0 && (
            <div className="vide">
              <p>Aucun patient trouvé pour « {requete} ».</p>
              {peutCreer && (
                <Link className="bouton bouton-vert" to={`/patients/nouveau?q=${encodeURIComponent(requete)}`}>
                  <UserPlus size={20} /> Créer ce patient
                </Link>
              )}
            </div>
          )}
          <ListePatients liste={affiches} />
          {proches.length > 0 && (
            <>
              <h3 className="sous-titre">Orthographe proche : est-ce un de ces patients ?</h3>
              <ListePatients liste={proches} />
              {peutCreer && resultats.length === 0 && (
                <Link className="bouton bouton-vert" to={`/patients/nouveau?q=${encodeURIComponent(requete)}`}>
                  <UserPlus size={20} /> Non, créer ce patient
                </Link>
              )}
            </>
          )}
        </>
      )}
    </Carte>
  )
}

function ListePatients({ liste }: { liste: Patient[] }) {
  return (
    <ul className="liste-patients">
      {liste.map((p) => (
        <li key={p._id}>
          <Link to={`/patients/${p.numeroDossier}`}>
            {p.photo ? <img src={p.photo} alt="" className="mini-photo" /> : <span className="mini-photo vide-photo"><User size={22} /></span>}
            <span className="lp-nom">
              <strong>{p.nom}</strong> {p.prenoms}
              <small>
                {p.numeroDossier} · {calculerAge(p.dateNaissance) ?? '?'} ans · {p.sexe === 'F' ? 'Femme' : 'Homme'}
              </small>
            </span>
            <span className="lp-tel">{formaterTelephone(p.telephone)}</span>
            <span className="lp-assurance">{p.assurance ? `${p.assurance.assureur} ${p.assurance.taux} %` : 'Sans assurance'}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
