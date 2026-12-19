import { AlertTriangle, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { alertesConstantes, calculerImc, interpreterImc, valeursImpossibles } from '../constantes'
import type { Constantes } from '../db/types'

type Cle = 'temperature' | 'tensionSystolique' | 'tensionDiastolique' | 'frequenceCardiaque' | 'poids' | 'taille'

const versTexte = (v?: number) => (v === undefined ? '' : String(v).replace('.', ','))
const versNombre = (t: string) => {
  const n = Number(t.replace(',', '.').trim())
  return t.trim() === '' || !Number.isFinite(n) ? undefined : n
}

/** Saisie des constantes (accueil ou médecin). Les virgules sont acceptées (38,5). */
export function SaisieConstantes({ valeur, changer, age }: { valeur: Constantes; changer: (c: Constantes) => void; age: number | null }) {
  const [textes, setTextes] = useState<Record<Cle, string>>(() => ({
    temperature: versTexte(valeur.temperature),
    tensionSystolique: versTexte(valeur.tensionSystolique),
    tensionDiastolique: versTexte(valeur.tensionDiastolique),
    frequenceCardiaque: versTexte(valeur.frequenceCardiaque),
    poids: versTexte(valeur.poids),
    taille: versTexte(valeur.taille),
  }))

  function maj(cle: Cle, texte: string) {
    const t = { ...textes, [cle]: texte }
    setTextes(t)
    changer({ ...valeur, [cle]: versNombre(texte) })
  }

  const alertes = alertesConstantes(valeur, age)
  const impossibles = valeursImpossibles(valeur)
  const imc = calculerImc(valeur.poids, valeur.taille)

  const champ = (cle: Cle, libelle: string, unite: string, alerte?: string) => (
    <label className={`constante ${alerte ? 'constante-alerte' : ''} ${impossibles.includes(cle) ? 'constante-impossible' : ''}`}>
      <span>{libelle}</span>
      <span className="constante-saisie">
        <input inputMode="decimal" value={textes[cle]} onChange={(e) => maj(cle, e.target.value)} aria-label={libelle} />
        <small>{unite}</small>
      </span>
      {alerte && <em><AlertTriangle size={14} /> {alerte}</em>}
      {impossibles.includes(cle) && <em>Valeur impossible ?</em>}
    </label>
  )

  return (
    <div className="saisie-constantes">
      {champ('temperature', 'Température', '°C', alertes.temperature)}
      <div className={`constante ${alertes.tension ? 'constante-alerte' : ''}`}>
        <span>Tension artérielle</span>
        <span className="constante-saisie">
          <input inputMode="numeric" value={textes.tensionSystolique} onChange={(e) => maj('tensionSystolique', e.target.value)} aria-label="Tension (haute)" placeholder="120" />
          /
          <input inputMode="numeric" value={textes.tensionDiastolique} onChange={(e) => maj('tensionDiastolique', e.target.value)} aria-label="Tension (basse)" placeholder="80" />
          <small>mmHg</small>
        </span>
        {alertes.tension && <em><AlertTriangle size={14} /> {alertes.tension}</em>}
      </div>
      {champ('frequenceCardiaque', 'Fréquence cardiaque', '/min', alertes.frequenceCardiaque)}
      {champ('poids', 'Poids', 'kg')}
      {champ('taille', 'Taille', 'cm')}
      <div className={`constante constante-imc ${alertes.imc ? 'constante-alerte' : imc ? 'constante-ok' : ''}`}>
        <span>IMC (calculé)</span>
        <strong>{imc ?? '—'}</strong>
        {imc && <em>{interpreterImc(imc)}</em>}
      </div>
    </div>
  )
}

/** Affichage des constantes (comme la maquette du médecin) avec alertes rouges. */
export function AffichageConstantes({ c, age }: { c: Constantes; age: number | null }) {
  const alertes = alertesConstantes(c, age)
  const imc = calculerImc(c.poids, c.taille)
  const ligne = (libelle: string, valeur: string | null, alerte?: string, ok?: boolean) => (
    <tr className={alerte ? 'ligne-alerte' : ''}>
      <th>{libelle}</th>
      <td>
        <span className={`valeur-constante ${alerte ? 'alerte' : ok ? 'ok' : ''}`}>
          {valeur ?? '—'} {alerte && <AlertTriangle size={16} aria-label={alerte} />}
        </span>
        {alerte && <small className="texte-alerte">{alerte}</small>}
      </td>
    </tr>
  )
  const num = (v?: number) => (v === undefined ? null : String(v).replace('.', ','))
  return (
    <table className="tableau-constantes">
      <caption>
        <Thermometer size={20} /> Constantes vitales
      </caption>
      <tbody>
        {ligne('Température (°C)', num(c.temperature), alertes.temperature)}
        {ligne('Tension artérielle', c.tensionSystolique || c.tensionDiastolique ? `${c.tensionSystolique ?? '?'} / ${c.tensionDiastolique ?? '?'}` : null, alertes.tension)}
        {ligne('Fréquence cardiaque', c.frequenceCardiaque ? `${c.frequenceCardiaque} /min` : null, alertes.frequenceCardiaque)}
        {ligne('Poids (kg)', num(c.poids))}
        {ligne('Taille (cm)', num(c.taille))}
        {ligne('IMC', imc ? `${String(imc).replace('.', ',')} (${interpreterImc(imc)})` : null, alertes.imc, !!imc)}
      </tbody>
    </table>
  )
}
