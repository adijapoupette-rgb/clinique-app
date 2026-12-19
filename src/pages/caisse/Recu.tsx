import { ArrowLeft, MessageCircle, Printer, Thermometer, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { annulerPaiement, peutCaisse } from '../../actionsCaisse'
import { fcfa, libelleMode, monnaieARendre } from '../../caisse'
import { Chargement, Champ } from '../../components/ui'
import { ADRESSE_CLINIQUE, NOM_CLINIQUE } from '../../config'
import { lienWhatsApp } from '../../consultation'
import { useDocument, useListe } from '../../db/hooks'
import type { DroitsCaisse, Paiement, Passage, Patient } from '../../db/types'
import { useUtilisateur } from '../../utilisateur'
import { isoVersFr, telephoneWhatsApp } from '../../utils/texte'

export function texteRecu(p: Paiement, patient: Patient): string {
  return [
    `*${NOM_CLINIQUE} — Reçu ${p.numeroRecu}*`,
    `${isoVersFr(p.date)} à ${p.heure}`,
    `Patient : ${patient.nom} ${patient.prenoms} (${patient.numeroDossier})`,
    '',
    ...p.lignes.map((l) => `• ${l.nom} : ${fcfa(l.partPatient)}${l.partAssureur ? ` (assureur ${fcfa(l.partAssureur)})` : ''}`),
    '',
    p.remise ? `Remise : ${fcfa(p.remise)}` : '',
    `*Payé : ${fcfa(p.montantPaye)}* — ${libelleMode(p.mode)}`,
    p.totalAssureur ? `Part ${p.assureur} : ${fcfa(p.totalAssureur)}` : '',
  ].filter((l, i, t) => l !== '' || (t[i - 1] !== '' && i > 0)).join('\n')
}

/** Tâche 3.3 : reçu imprimable et partage WhatsApp. Annulation selon les droits (3.5). */
export function Recu() {
  const { id } = useParams()
  const p = useDocument<Paiement>(id)
  const patient = useDocument<Patient>(p?.patientId)
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')
  const passages = useListe<Passage>('passage')
  const { utilisateur } = useUtilisateur()
  const naviguer = useNavigate()
  const [motif, setMotif] = useState('')
  const [annulerOuvert, setAnnulerOuvert] = useState(false)
  const [erreur, setErreur] = useState('')

  if (p === undefined || (p && patient === undefined)) return <Chargement />
  if (!p || !patient) return <p>Reçu introuvable.</p>

  const passageEnAttente = passages?.find((x) => x.patientId === patient._id && x.date === p.date && x.statut === 'en-attente')
  const whatsapp = lienWhatsApp(telephoneWhatsApp(patient.telephone), texteRecu(p, patient))

  async function annuler() {
    try {
      await annulerPaiement(p!, motif, utilisateur!)
      setAnnulerOuvert(false)
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  return (
    <div className="pile">
      <div className="barre-boutons gauche ne-pas-imprimer">
        <button className="bouton bouton-secondaire" onClick={() => naviguer('/facturation')}><ArrowLeft size={20} /> Caisse</button>
        <button className="bouton bouton-primaire" onClick={() => window.print()}><Printer size={20} /> Imprimer</button>
        <a className="bouton bouton-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={20} /> WhatsApp</a>
        {passageEnAttente && (
          <Link className="bouton bouton-orange" to={`/file-attente/${encodeURIComponent(passageEnAttente._id)}/constantes`}><Thermometer size={20} /> Prendre les constantes</Link>
        )}
        {!p.annulation && peutCaisse(utilisateur, droits, 'annuler') && (
          <button className="bouton bouton-secondaire" onClick={() => setAnnulerOuvert(!annulerOuvert)}><XCircle size={20} /> Annuler ce paiement</button>
        )}
      </div>

      {annulerOuvert && (
        <div className="carte ne-pas-imprimer">
          <Champ libelle="Motif de l'annulation *">
            <input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Ex. : erreur de prestation" />
          </Champ>
          {erreur && <p className="champ-message-erreur">{erreur}</p>}
          <button className="bouton-danger" onClick={annuler}>Confirmer l'annulation</button>
        </div>
      )}

      <article className="ordonnance recu">
        {p.annulation && <div className="tampon-annule">ANNULÉ — {p.annulation.motif} ({p.annulation.par})</div>}
        <header>
          <div><strong>{NOM_CLINIQUE}</strong><span>{ADRESSE_CLINIQUE}</span></div>
          <div className="ord-medecin"><strong>Reçu {p.numeroRecu}</strong><span>{isoVersFr(p.date)} à {p.heure}</span></div>
        </header>
        <p><strong>{patient.nom} {patient.prenoms}</strong> — {patient.numeroDossier}{p.assureur ? ` — ${p.assureur}` : ''}</p>
        <table className="tableau">
          <thead><tr><th>Prestation</th><th>Prix</th><th>Part assureur</th><th>Part patient</th></tr></thead>
          <tbody>
            {p.lignes.map((l, i) => (
              <tr key={i}><td>{l.nom}</td><td>{fcfa(l.prix)}</td><td>{fcfa(l.partAssureur)}</td><td>{fcfa(l.partPatient)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="recu-totaux">
          {p.remise > 0 && <p>Remise : − {fcfa(p.remise)}</p>}
          <p className="recu-paye">Payé : {fcfa(p.montantPaye)}</p>
          <p>Mode : {libelleMode(p.mode)}{p.reference ? ` — n° ${p.reference}` : ''}</p>
          {p.recu !== undefined && p.mode === 'especes' && <p>Reçu : {fcfa(p.recu)} — Rendu : {fcfa(monnaieARendre(p.recu, p.montantPaye))}</p>}
          {p.totalAssureur > 0 && <p>Part {p.assureur} (tiers payant) : {fcfa(p.totalAssureur)}</p>}
        </div>
        <footer>Caissier : {p.caissier}</footer>
      </article>
    </div>
  )
}
