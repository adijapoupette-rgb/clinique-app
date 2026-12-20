import { Plus, Receipt, Save, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { fcfa } from '../caisse'
import { enregistrer, preparerBase } from '../db/base'
import { useDocument, useListe } from '../db/hooks'
import type { CategoriePrestation, DroitsCaisse, Prestation } from '../db/types'
import { normaliser } from '../utils/texte'
import { Carte } from './ui'

const CATEGORIES: [CategoriePrestation, string][] = [['consultation', 'Consultation'], ['analyse', 'Analyse'], ['imagerie', 'Imagerie'], ['soin', 'Soin'], ['autre', 'Autre']]

/** Tâche 3.1 : liste des prestations et des prix, modifiable par l'administrateur. */
export function Prestations() {
  const liste = useListe<Prestation>('prestation')
  const [nom, setNom] = useState('')
  const [categorie, setCategorie] = useState<CategoriePrestation>('analyse')
  const [prix, setPrix] = useState('')
  const [erreur, setErreur] = useState('')

  async function ajouter() {
    const p = Math.round(Number(prix))
    if (!nom.trim()) return setErreur('Nom obligatoire')
    if (!Number.isFinite(p) || p < 0) return setErreur('Prix impossible')
    const id = `prestation:${normaliser(nom).replace(/[^a-z0-9]+/g, '-')}`
    if (liste?.some((x) => x._id === id)) return setErreur('Cette prestation existe déjà')
    await enregistrer(await preparerBase(), { _id: id, type: 'prestation', nom: nom.trim(), categorie, prix: p, couverte: true, actif: true })
    setNom('')
    setPrix('')
    setErreur('')
  }

  return (
    <Carte titre="Tarifs : ce que la clinique fait payer" icone={Receipt}>
      <p className="a-venir">C'est la liste des prix de la clinique : consultation, analyses, soins, imagerie… Quand le médecin demande un examen ou un soin, ou quand l'accueil encaisse, l'app prend le prix ici. Si le patient est assuré et que la case « Remboursé par l'assurance » est cochée, l'app calcule toute seule la part de l'assurance et la part du patient.</p>
      <p className="a-venir">Changer un prix compte pour les prochaines demandes ; ce qui est déjà demandé garde son ancien prix. Décoche « Active » pour retirer une prestation de la liste sans l'effacer.</p>
      <div className="tableau-defilant">
        <table className="tableau">
          <thead><tr><th>Prestation</th><th>Catégorie</th><th>Prix (FCFA)</th><th>Remboursé par l'assurance</th><th>Active</th><th></th></tr></thead>
          <tbody>{liste?.sort((a, b) => a.categorie.localeCompare(b.categorie) || a.nom.localeCompare(b.nom)).map((p) => <LignePrestation key={p._id + p._rev} p={p} />)}</tbody>
        </table>
      </div>
      <form className="ajout-ligne large" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
        <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nouvelle prestation (ex. Échographie)" aria-label="Nom de la nouvelle prestation" />
        <select value={categorie} onChange={(e) => setCategorie(e.target.value as CategoriePrestation)} aria-label="Catégorie">
          {CATEGORIES.map(([c, l]) => <option key={c} value={c}>{l}</option>)}
        </select>
        <input inputMode="numeric" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="Prix" aria-label="Prix de la nouvelle prestation" />
        <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Ajouter</button>
      </form>
      {erreur && <p className="champ-message-erreur">{erreur}</p>}
    </Carte>
  )
}

function LignePrestation({ p }: { p: Prestation }) {
  const [prix, setPrix] = useState(String(p.prix))
  const [couverte, setCouverte] = useState(p.couverte)
  const [actif, setActif] = useState(p.actif)
  const modifie = prix !== String(p.prix) || couverte !== p.couverte || actif !== p.actif
  const n = Math.round(Number(prix))
  const valide = Number.isFinite(n) && n >= 0
  async function sauver() {
    if (!valide) return
    await enregistrer(await preparerBase(), { ...p, prix: n, couverte, actif })
  }
  return (
    <tr className={actif ? '' : 'ligne-annulee'}>
      <td>{p.nom}</td>
      <td>{CATEGORIES.find(([c]) => c === p.categorie)?.[1]}</td>
      <td><input className="petit-champ" inputMode="numeric" value={prix} onChange={(e) => setPrix(e.target.value)} aria-label={`Prix ${p.nom}`} /> <small className="a-venir">{valide ? fcfa(n) : '?'}</small></td>
      <td><input type="checkbox" checked={couverte} onChange={(e) => setCouverte(e.target.checked)} aria-label={`${p.nom} pris en charge`} /></td>
      <td><input type="checkbox" checked={actif} onChange={(e) => setActif(e.target.checked)} aria-label={`${p.nom} active`} /></td>
      <td>{modifie && <button className="bouton bouton-primaire petit" onClick={sauver} disabled={!valide}><Save size={16} /> Enregistrer</button>}</td>
    </tr>
  )
}

/** Tâche 3.5 : ce que l'accueil a le droit de faire à la caisse. */
export function DroitsCaisseCarte() {
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')
  if (droits === undefined) return null
  const d: DroitsCaisse = droits ?? { _id: 'parametre:droits-caisse', type: 'parametre', encaisser: true, annuler: false, remise: false }
  const changer = async (cle: 'encaisser' | 'annuler' | 'remise', v: boolean) => enregistrer(await preparerBase(), { ...d, [cle]: v })
  return (
    <Carte titre="Droits de caisse de l'accueil" icone={ShieldCheck}>
      <p className="a-venir">L'administrateur peut toujours tout faire. Le médecin n'a pas accès à la caisse.</p>
      {([['encaisser', 'Encaisser les paiements'], ['annuler', 'Annuler un paiement (avec motif)'], ['remise', 'Faire une remise']] as const).map(([cle, l]) => (
        <label key={cle} className="case">
          <input type="checkbox" checked={d[cle]} onChange={(e) => changer(cle, e.target.checked)} /> {l}
        </label>
      ))}
    </Carte>
  )
}
