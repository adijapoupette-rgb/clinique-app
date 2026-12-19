import { ClipboardList, FileText, FlaskConical, History, Save, Stethoscope } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { enregistrer, preparerBase } from '../db/base'
import { nomMedecin, useAnnuaire } from '../db/hooks'
import type { Passage, Patient } from '../db/types'
import { isoVersFr } from '../utils/texte'
import { BadgeStatut } from './ui'

type Onglet = 'consultation' | 'antecedents' | 'examens' | 'ordonnances' | 'suivi'

/** Tâche 1.13 : onglets du dossier médical (Antécédents, Examens, Ordonnances, Suivi). */
export function DossierOnglets({ patient, passages, consultation }: { patient: Patient; passages: Passage[]; consultation?: ReactNode }) {
  const [onglet, setOnglet] = useState<Onglet>(consultation ? 'consultation' : 'suivi')
  const onglets: { id: Onglet; libelle: string; icone: typeof History }[] = [
    ...(consultation ? [{ id: 'consultation' as const, libelle: 'Consultation', icone: Stethoscope }] : []),
    { id: 'antecedents', libelle: 'Antécédents', icone: ClipboardList },
    { id: 'examens', libelle: 'Examens', icone: FlaskConical },
    { id: 'ordonnances', libelle: 'Ordonnances', icone: FileText },
    { id: 'suivi', libelle: 'Suivi', icone: History },
  ]
  return (
    <div>
      <div className="onglets" role="tablist">
        {onglets.map(({ id, libelle, icone: Icone }) => (
          <button key={id} role="tab" aria-selected={onglet === id} className={onglet === id ? 'actif' : ''} onClick={() => setOnglet(id)}>
            <Icone size={20} /> {libelle}
          </button>
        ))}
      </div>
      <div className="contenu-onglet">
        {onglet === 'consultation' && consultation}
        {onglet === 'antecedents' && <Antecedents patient={patient} />}
        {onglet === 'examens' && <Examens passages={passages} />}
        {onglet === 'ordonnances' && <Ordonnances passages={passages} />}
        {onglet === 'suivi' && <Suivi passages={passages} />}
      </div>
    </div>
  )
}

function Antecedents({ patient }: { patient: Patient }) {
  const [texte, setTexte] = useState(patient.antecedents ?? '')
  const [message, setMessage] = useState('')
  async function sauver() {
    const db = await preparerBase()
    const actuel = await db.get(patient._id)
    await enregistrer(db, { ...(actuel as Patient), antecedents: texte })
    setMessage('Antécédents enregistrés.')
  }
  return (
    <section className="carte">
      <label className="champ">
        <span className="champ-libelle">Antécédents médicaux, chirurgicaux, allergies, traitements en cours</span>
        <textarea rows={6} value={texte} onChange={(e) => { setTexte(e.target.value); setMessage('') }} placeholder="Ex. : HTA depuis 2019, allergie à la pénicilline, césarienne en 2021…" />
      </label>
      <div className="barre-boutons gauche">
        <button className="bouton bouton-primaire" onClick={sauver}><Save size={18} /> Enregistrer</button>
        {message && <span className="message-ok">{message}</span>}
      </div>
    </section>
  )
}

function Examens({ passages }: { passages: Passage[] }) {
  const avec = passages.filter((p) => p.consultation?.examens.length)
  return (
    <section className="carte">
      {avec.length === 0 ? (
        <p className="a-venir">Aucun examen demandé.</p>
      ) : (
        <table className="tableau">
          <thead><tr><th>Date</th><th>Examens demandés</th><th>Résultat</th></tr></thead>
          <tbody>
            {avec.map((p) => (
              <tr key={p._id}>
                <td>{isoVersFr(p.date)}</td>
                <td>{p.consultation!.examens.join(', ')}</td>
                <td className="a-venir">En attente (laboratoire plus tard)</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function Ordonnances({ passages }: { passages: Passage[] }) {
  const avec = passages.filter((p) => p.consultation?.traitement.length)
  return (
    <section className="carte">
      {avec.length === 0 ? (
        <p className="a-venir">Aucune ordonnance.</p>
      ) : (
        <table className="tableau">
          <thead><tr><th>Date</th><th>Traitement</th><th></th></tr></thead>
          <tbody>
            {avec.map((p) => (
              <tr key={p._id}>
                <td>{isoVersFr(p.date)}</td>
                <td>{p.consultation!.traitement.map((l) => l.medicament).join(', ')}</td>
                <td><Link to={`/ordonnances/${encodeURIComponent(p._id)}`}>Voir / imprimer</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function Suivi({ passages }: { passages: Passage[] }) {
  const annuaire = useAnnuaire()
  return (
    <section className="carte">
      {passages.length === 0 ? (
        <p className="a-venir">Aucune visite.</p>
      ) : (
        <table className="tableau">
          <thead><tr><th>Date</th><th>Motif</th><th>Médecin</th><th>Diagnostic</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            {passages.map((p) => (
              <tr key={p._id}>
                <td>{isoVersFr(p.date)} {p.heureArrivee}</td>
                <td>{p.motif}</td>
                <td>{nomMedecin(annuaire.medecin.get(p.medecinId))}</td>
                <td>{p.consultation?.diagnostic || '—'}</td>
                <td><BadgeStatut statut={p.statut} /></td>
                <td><Link to={`/consultations/${encodeURIComponent(p._id)}`}>Ouvrir</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
