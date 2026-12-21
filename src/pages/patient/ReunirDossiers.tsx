import { Merge, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Carte, ChoixBoutons, Chargement } from '../../components/ui'
import { preparerBase } from '../../db/base'
import { useListe } from '../../db/hooks'
import type { Passage, Patient } from '../../db/types'
import { reunirDossiers } from '../../fusionDossiers'
import { nomComplet, rechercherPatients } from '../../patients'
import { formaterTelephone, isoVersFr } from '../../utils/texte'

/** Réunir deux dossiers du même patient (enregistré deux fois). Réservé à l'accueil. */
export function ReunirDossiers() {
  const { numero } = useParams()
  const [params] = useSearchParams()
  const patients = useListe<Patient>('patient')
  const passages = useListe<Passage>('passage')
  const naviguer = useNavigate()
  const [requete, setRequete] = useState('')
  const [autreNumero, setAutreNumero] = useState(params.get('avec') ?? '')
  const [garder, setGarder] = useState<string>('')
  const [verifie, setVerifie] = useState(false)
  const [enCours, setEnCours] = useState(false)

  if (patients === null || passages === null) return <Chargement />
  const actuel = patients.find((p) => p.numeroDossier === numero)
  if (!actuel) return <Carte titre="Patient introuvable"><Link to="/patients">Retour à la recherche</Link></Carte>
  const autre = patients.find((p) => p.numeroDossier === autreNumero && p._id !== actuel._id)
  const resultats = requete.trim() ? rechercherPatients(patients, requete).filter((p) => p._id !== actuel._id).slice(0, 8) : []
  // Par défaut on garde le dossier le plus ancien (le plus petit numéro)
  const numeroGarde = garder || (autre && autre.numeroDossier < actuel.numeroDossier ? autre.numeroDossier : actuel.numeroDossier)
  const visites = (p: Patient) => passages.filter((x) => x.patientId === p._id).length

  async function reunir() {
    if (!autre) return
    const [g, r] = numeroGarde === actuel!.numeroDossier ? [actuel!, autre] : [autre, actuel!]
    setEnCours(true)
    try {
      await reunirDossiers(await preparerBase(), g._id, r._id)
      naviguer(`/patients/${g.numeroDossier}`, { replace: true })
    } finally {
      setEnCours(false)
    }
  }

  const ligne = (libelle: string, f: (p: Patient) => string) => (
    <tr><th>{libelle}</th><td>{f(actuel)}</td><td>{autre ? f(autre) : ''}</td></tr>
  )

  return (
    <Carte titre="Réunir deux dossiers du même patient" icone={Merge}>
      <p>Utilise cette page quand le même patient a été enregistré deux fois. Ses visites, rendez-vous et paiements seront tous dans un seul dossier.</p>

      {!autre && (
        <>
          <h3 className="sous-titre">Avec quel dossier ?</h3>
          <div className="barre-recherche">
            <Search size={24} />
            <input autoFocus type="search" placeholder="Téléphone, nom ou n° de dossier…" value={requete} onChange={(e) => setRequete(e.target.value)} aria-label="Chercher l'autre dossier" />
          </div>
          <ul className="liste-simple">
            {resultats.map((p) => (
              <li key={p._id}>
                <button type="button" className="bouton bouton-secondaire" onClick={() => setAutreNumero(p.numeroDossier)}>
                  {nomComplet(p)} — {p.numeroDossier} — {formaterTelephone(p.telephone)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {autre && (
        <>
          <table className="tableau">
            <thead><tr><th></th><th>{actuel.numeroDossier}</th><th>{autre.numeroDossier}</th></tr></thead>
            <tbody>
              {ligne('Nom', nomComplet)}
              {ligne('Téléphone', (p) => formaterTelephone(p.telephone))}
              {ligne('Naissance', (p) => (p.dateApproximative ? `vers ${p.dateNaissance.slice(0, 4)}` : isoVersFr(p.dateNaissance)))}
              {ligne('Assurance', (p) => (p.assurance ? `${p.assurance.assureur} ${p.assurance.taux} %` : '—'))}
              {ligne('Adresse', (p) => [p.commune, p.quartier].filter(Boolean).join(', ') || '—')}
              {ligne('Visites', (p) => String(visites(p)))}
            </tbody>
          </table>
          <h3 className="sous-titre">Quel numéro garder ?</h3>
          <ChoixBoutons libelle="Numéro gardé" valeur={numeroGarde} changer={setGarder} options={[actuel, autre].map((p) => ({ valeur: p.numeroDossier, libelle: p.numeroDossier }))} />
          <p className="a-venir">Les informations du dossier gardé restent ; les cases vides sont complétées avec l'autre dossier. L'autre numéro se retrouve encore par la recherche.</p>
          <label className="case">
            <input type="checkbox" checked={verifie} onChange={(e) => setVerifie(e.target.checked)} />
            J'ai vérifié avec le patient : c'est la même personne
          </label>
          <div className="barre-boutons">
            <button type="button" className="bouton bouton-secondaire" onClick={() => setAutreNumero('')}>Choisir un autre dossier</button>
            <button type="button" className="bouton bouton-vert" disabled={!verifie || enCours} onClick={reunir}>
              <Merge size={20} /> Réunir les deux dossiers
            </button>
          </div>
        </>
      )}
    </Carte>
  )
}
