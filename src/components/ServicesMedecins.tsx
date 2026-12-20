// L'administrateur crée les services et les médecins (utile après une installation vide).
import { Building2, Plus, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { creerCompte, verifierCode } from '../comptes'
import { enregistrer, obtenir, preparerBase } from '../db/base'
import { useListe } from '../db/hooks'
import type { Medecin, Service } from '../db/types'
import { nouveauMedecin, nouveauService, SERVICES_COURANTS } from '../equipe'
import { formaterTelephone, slug } from '../utils/texte'
import { Carte, Pastilles } from './ui'

export function ServicesCarte() {
  const services = useListe<Service>('service')
  const medecins = useListe<Medecin>('medecin')
  const [autre, setAutre] = useState('')
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const noms = (services ?? []).map((s) => s.nom)
  // La liste toute prête, plus les services ajoutés à la main
  const options = [...SERVICES_COURANTS, ...noms.filter((n) => !SERVICES_COURANTS.some((c) => slug(c) === slug(n)))]
  const choisis = options.filter((o) => (services ?? []).some((s) => s._id === `service:${slug(o)}`))

  const dire = (texte: string, reussi: boolean) => { setMessage(texte); setOk(reussi) }

  async function ajouter(nom: string) {
    try {
      const s = nouveauService(nom, services ?? [])
      await enregistrer(await preparerBase(), s)
      dire(`Service « ${s.nom} » ajouté.`, true)
      return true
    } catch (e) {
      dire((e as Error).message, false)
      return false
    }
  }

  async function retirer(nom: string) {
    const id = `service:${slug(nom)}`
    const occupe = (medecins ?? []).find((m) => m.serviceId === id)
    if (occupe) return dire(`Impossible de retirer « ${nom} » : ${occupe.titre} ${occupe.nom} ${occupe.prenoms} est dans ce service.`, false)
    const db = await preparerBase()
    const doc = await obtenir<Service>(db, id)
    if (doc) await db.remove(doc as never)
    dire(`Service « ${nom} » retiré.`, true)
  }

  async function changer(nouvelle: string[]) {
    const ajoute = nouvelle.find((n) => !choisis.includes(n))
    const retire = choisis.find((n) => !nouvelle.includes(n))
    if (ajoute) await ajouter(ajoute)
    if (retire) await retirer(retire)
  }

  return (
    <Carte titre="Services de la clinique" icone={Building2}>
      <p className="a-venir">Coche les services de ta clinique (un clic pour cocher, un autre pour décocher). La file d'attente et les rendez-vous se filtrent par service, et chaque médecin appartient à un service.</p>
      <Pastilles options={options} choisies={choisis} changer={changer} />
      <h3 className="sous-titre">Un service qui n'est pas dans la liste ?</h3>
      <form className="ajout-ligne" onSubmit={async (e) => { e.preventDefault(); if (await ajouter(autre)) setAutre('') }}>
        <input value={autre} onChange={(e) => { setAutre(e.target.value); setMessage('') }} placeholder="Nom du service" aria-label="Nom du nouveau service" />
        <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter un autre service</button>
      </form>
      {message && <p className={ok ? 'message-ok' : 'champ-message-erreur'}>{message}</p>}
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
      // Code obligatoire : sans compte, le médecin ne pourrait pas se connecter pour voir sa file.
      if (!code) throw new Error('Donne-lui un code provisoire : sans compte, il ne pourrait pas se connecter.')
      const e = verifierCode(code)
      if (e) throw new Error(e)
      const db = await preparerBase()
      await enregistrer(db, m)
      const nomComplet = `${m.titre} ${m.nom} ${m.prenoms}`
      await enregistrer(db, await creerCompte({ nom: nomComplet, nomFamille: m.nom, prenoms: m.prenoms, telephone: m.telephone, roles: ['medecin'], medecinId: m._id, code }))
      setMessage(`${nomComplet} est ajouté, avec son compte. Donne-lui ce code provisoire : à sa première connexion, l'app lui demandera de choisir son propre code.`)
      setSaisie({ ...saisie, nom: '', prenoms: '', telephone: '' })
      setCode('')
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <Carte titre="Médecins" icone={Stethoscope}>
      <p className="a-venir">Ajoute ici chaque médecin de la clinique. Son compte est créé en même temps, avec le code provisoire que tu lui donnes. Ses horaires de départ (lundi au vendredi, 8 h – 16 h) se changent dans « Horaires des médecins ».</p>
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
        <p className="champ-message-erreur">Ajoute d'abord un service (carte « Services de la clinique ») : chaque médecin appartient à un service.</p>
      ) : (
        <form className="ajout-ligne large" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
          <input value={saisie.titre} onChange={changer('titre')} placeholder="Titre" aria-label="Titre du médecin" style={{ maxWidth: '5rem' }} />
          <input value={saisie.nom} onChange={changer('nom')} placeholder="Nom" aria-label="Nom du médecin" />
          <input value={saisie.prenoms} onChange={changer('prenoms')} placeholder="Prénoms" aria-label="Prénoms du médecin" />
          <select value={saisie.serviceId} onChange={changer('serviceId')} aria-label="Service du médecin">
            <option value="">Choisir le service…</option>
            {services?.map((s) => <option key={s._id} value={s._id}>{s.nom}</option>)}
          </select>
          <input inputMode="tel" value={saisie.telephone} onChange={changer('telephone')} placeholder="Téléphone" aria-label="Téléphone du médecin" />
          <input type="password" inputMode="numeric" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setMessage('') }} placeholder="Code provisoire" aria-label="Code provisoire du médecin" />
          <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter le médecin</button>
        </form>
      )}
      {message && <p className={message.includes('est ajouté') ? 'message-ok' : 'champ-message-erreur'}>{message}</p>}
    </Carte>
  )
}
