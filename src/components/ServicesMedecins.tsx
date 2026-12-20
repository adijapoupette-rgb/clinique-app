// L'administrateur crée les services et les médecins (utile après une installation vide).
import { Building2, Plus, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { creerCompte, verifierCode } from '../comptes'
import { enregistrer, preparerBase } from '../db/base'
import { useListe } from '../db/hooks'
import type { Medecin, Service } from '../db/types'
import { nouveauMedecin, nouveauService } from '../equipe'
import { formaterTelephone } from '../utils/texte'
import { Carte } from './ui'

export function ServicesCarte() {
  const services = useListe<Service>('service')
  const [nom, setNom] = useState('')
  const [message, setMessage] = useState('')

  async function ajouter() {
    try {
      const s = nouveauService(nom, services ?? [])
      await enregistrer(await preparerBase(), s)
      setNom('')
      setMessage(`Service « ${s.nom} » ajouté.`)
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <Carte titre="Services" icone={Building2}>
      <p className="a-venir">Les services de la clinique (ex. Médecine générale, Gynécologie). La file d'attente se filtre par service.</p>
      {services && services.length > 0 ? (
        <ul className="comptes">{[...services].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((s) => <li key={s._id}>{s.nom}</li>)}</ul>
      ) : (
        <p className="petit-texte">Aucun service pour l'instant. Commence par en ajouter un.</p>
      )}
      <form className="ajout-ligne" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
        <input value={nom} onChange={(e) => { setNom(e.target.value); setMessage('') }} placeholder="Nouveau service" aria-label="Nom du nouveau service" />
        <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter le service</button>
      </form>
      {message && <p className={message.startsWith('Service') ? 'message-ok' : 'champ-message-erreur'}>{message}</p>}
    </Carte>
  )
}

export function MedecinsCarte() {
  const services = useListe<Service>('service')
  const medecins = useListe<Medecin>('medecin')
  const [saisie, setSaisie] = useState({ titre: 'Dr', nom: '', prenoms: '', serviceId: '', telephone: '' })
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const changer = (champ: keyof typeof saisie) => (e: { target: { value: string } }) => { setSaisie({ ...saisie, [champ]: e.target.value }); setMessage('') }
  const nomService = (id: string) => services?.find((s) => s._id === id)?.nom ?? '—'

  async function ajouter() {
    try {
      const m = nouveauMedecin(saisie, medecins ?? [], services ?? [])
      if (code) {
        const e = verifierCode(code)
        if (e) throw new Error(e)
      }
      const db = await preparerBase()
      await enregistrer(db, m)
      const nomComplet = `${m.titre} ${m.nom} ${m.prenoms}`
      if (code) {
        await enregistrer(db, await creerCompte({ nom: nomComplet, roles: ['medecin'], medecinId: m._id, code }))
        setMessage(`${nomComplet} est ajouté, avec son compte. Donne-lui ce code provisoire : à sa première connexion, l'app lui demandera de choisir son propre code.`)
      } else {
        setMessage(`${nomComplet} est ajouté. Pour qu'il puisse se connecter, crée son compte dans « Comptes et codes PIN ».`)
      }
      setSaisie({ ...saisie, nom: '', prenoms: '', telephone: '' })
      setCode('')
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <Carte titre="Médecins" icone={Stethoscope}>
      <p className="a-venir">Ajoute ici chaque médecin de la clinique. Si tu lui donnes un code provisoire, son compte est créé en même temps. Ses horaires de départ (lundi au vendredi, 8 h – 16 h) se changent dans « Horaires des médecins ».</p>
      {medecins && medecins.length > 0 ? (
        <div className="tableau-defilant">
          <table className="tableau">
            <thead><tr><th>Médecin</th><th>Service</th><th>Téléphone</th></tr></thead>
            <tbody>
              {[...medecins].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((m) => (
                <tr key={m._id}><td>{m.titre} {m.nom} {m.prenoms}</td><td>{nomService(m.serviceId)}</td><td>{m.telephone ? formaterTelephone(m.telephone) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="petit-texte">Aucun médecin pour l'instant.</p>
      )}
      {services && services.length === 0 ? (
        <p className="champ-message-erreur">Ajoute d'abord un service (carte « Services ») : chaque médecin appartient à un service.</p>
      ) : (
        <form className="ajout-ligne large" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
          <input value={saisie.titre} onChange={changer('titre')} placeholder="Titre" aria-label="Titre du médecin" style={{ maxWidth: '5rem' }} />
          <input value={saisie.nom} onChange={changer('nom')} placeholder="Nom" aria-label="Nom du médecin" />
          <input value={saisie.prenoms} onChange={changer('prenoms')} placeholder="Prénoms" aria-label="Prénoms du médecin" />
          <select value={saisie.serviceId} onChange={changer('serviceId')} aria-label="Service du médecin">
            <option value="">Choisir le service…</option>
            {services?.map((s) => <option key={s._id} value={s._id}>{s.nom}</option>)}
          </select>
          <input inputMode="tel" value={saisie.telephone} onChange={changer('telephone')} placeholder="Téléphone (facultatif)" aria-label="Téléphone du médecin" />
          <input type="password" inputMode="numeric" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setMessage('') }} placeholder="Code provisoire (facultatif)" aria-label="Code provisoire du médecin" />
          <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter le médecin</button>
        </form>
      )}
      {message && <p className={message.includes('est ajouté') ? 'message-ok' : 'champ-message-erreur'}>{message}</p>}
    </Carte>
  )
}
