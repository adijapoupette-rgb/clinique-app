import { Plus, Settings, ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { HorairesMedecins } from '../components/HorairesMedecins'
import { MedecinsCarte, ServicesCarte } from '../components/ServicesMedecins'
import { ComptesCarte, SauvegardeCarte, SynchroCarte } from '../components/ParametresAppareils'
import { DroitsCaisseCarte, Prestations } from '../components/ParametresCaisse'
import { Carte } from '../components/ui'
import { compter, effacerTout, enregistrer, preparerBase, reinitialiserDonneesTest, type Comptes } from '../db/base'
import { ASSUREURS_COURANTS, listeAssureurs } from '../assureurs'
import { useUtilisateur } from '../utilisateur'
import { useDocument } from '../db/hooks'
import type { ListeAssureurs } from '../db/types'

export function Parametres() {
  const [comptes, setComptes] = useState<Comptes | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [message, setMessage] = useState('')

  const { deconnecter } = useUtilisateur()
  const rafraichir = () => preparerBase().then(compter).then(setComptes)

  async function toutEffacer() {
    if (!window.confirm('Tout effacer sur cet appareil (comptes, patients, médecins, prix) pour repartir de zéro, comme une nouvelle installation ?')) return
    setEnCours(true)
    await effacerTout(await preparerBase())
    setEnCours(false)
    deconnecter()
  }
  useEffect(() => {
    rafraichir()
  }, [])

  async function reinitialiser() {
    if (!window.confirm('Effacer toutes les données et remettre les données de test de départ ?')) return
    setEnCours(true)
    await reinitialiserDonneesTest(await preparerBase())
    await rafraichir()
    setEnCours(false)
    setMessage('Les données de test ont été remises à zéro.')
  }

  return (
    <div className="pile">
      <ServicesCarte />
      <MedecinsCarte />
      <ComptesCarte />
      <SynchroCarte />
      <SauvegardeCarte />
      <Prestations />
      <DroitsCaisseCarte />
      <HorairesMedecins />
      <Assureurs />
      <Carte titre="Paramètres" icone={Settings}>
        <h3 className="sous-titre">Données enregistrées sur cet appareil</h3>
        {comptes ? (
          <ul className="comptes">
            <li><strong>{comptes.patients}</strong> patients</li>
            <li><strong>{comptes.medecins}</strong> médecins</li>
            <li><strong>{comptes.services}</strong> services</li>
            <li><strong>{comptes.rendezVous}</strong> rendez-vous</li>
          </ul>
        ) : (
          <p>Chargement…</p>
        )}

        <details className="zone-test">
          <summary>Zone de test</summary>
          <p>Les données actuelles sont fictives. Ce bouton efface tout ce qui a été saisi sur cet appareil et remet les données de départ (avec une file d'attente et des rendez-vous pour aujourd'hui).</p>
          <button className="bouton-danger" onClick={reinitialiser} disabled={enCours}>
            {enCours ? 'Réinitialisation…' : 'Réinitialiser les données de test'}
          </button>
          {message && <p className="message-ok">{message}</p>}
          <p>Pour tester un tout premier démarrage : ce bouton efface tout, y compris les comptes. L'app revient à l'écran « Je suis ». Il faut alors choisir Administrateur pour créer le premier compte.</p>
          <button className="bouton-danger" onClick={toutEffacer} disabled={enCours}>
            Tout effacer (comme une nouvelle installation)
          </button>
        </details>
      </Carte>
    </div>
  )
}

/** Tâche 1.5 : liste d'assureurs modifiable. */
function Assureurs() {
  const doc = useDocument<ListeAssureurs>('parametre:assureurs')
  const [nouveau, setNouveau] = useState('')
  const liste = doc?.liste ?? []
  const toutes = listeAssureurs(liste)
  const ajoutee = (a: string) => !ASSUREURS_COURANTS.some((c) => c.toLowerCase() === a.toLowerCase())

  async function sauver(l: string[]) {
    const db = await preparerBase()
    const actuel = doc ?? { _id: 'parametre:assureurs' as const, type: 'parametre' as const, liste: [] }
    await enregistrer(db, { ...actuel, liste: l })
  }

  async function ajouter() {
    const nom = nouveau.trim()
    if (!nom || toutes.some((a) => a.toLowerCase() === nom.toLowerCase())) return
    await sauver([...liste, nom].sort((a, b) => a.localeCompare(b, 'fr')))
    setNouveau('')
  }

  return (
    <Carte titre="Assurances" icone={ShieldCheck}>
      <p className="a-venir">Les assurances proposées à l'accueil : les plus courantes en Côte d'Ivoire sont déjà là. Ajoute ici celles qui manquent (l'accueil peut aussi en ajouter une avec « Autre assurance » en enregistrant un patient).</p>
      <ul className="liste-assureurs">
        {toutes.map((a) => (
          <li key={a}>
            {a}
            {ajoutee(a) && liste.includes(a) && <button className="bouton bouton-secondaire petit" onClick={() => window.confirm(`Retirer ${a} de la liste ?`) && sauver(liste.filter((x) => x !== a))} aria-label={`Retirer ${a}`}>
              <Trash2 size={16} />
            </button>}
          </li>
        ))}
      </ul>
      <form className="ajout-ligne" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
        <input value={nouveau} onChange={(e) => setNouveau(e.target.value)} placeholder="Autre assurance" aria-label="Nouvelle assurance" />
        <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter</button>
      </form>
    </Carte>
  )
}
