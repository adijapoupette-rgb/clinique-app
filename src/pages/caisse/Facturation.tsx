import { Banknote, Lock, ReceiptText, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { peutCaisse } from '../../actionsCaisse'
import { fcfa, libelleMode, totaux } from '../../caisse'
import { Carte, Chargement } from '../../components/ui'
import { dateISO } from '../../db/donneesTest'
import { useAnnuaire, useDocument, useListe } from '../../db/hooks'
import type { Acte, DroitsCaisse, Paiement } from '../../db/types'
import { useUtilisateur } from '../../utilisateur'
import { isoVersFr } from '../../utils/texte'

/** Page Caisse : ce qui reste à encaisser et les encaissements du jour. */
export function Facturation() {
  const actes = useListe<Acte>('acte')
  const paiements = useListe<Paiement>('paiement')
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')
  const annuaire = useAnnuaire()
  const { utilisateur } = useUtilisateur()
  if (actes === null || paiements === null || !annuaire.pret || droits === undefined) return <Chargement />

  const peutEncaisser = peutCaisse(utilisateur, droits, 'encaisser')
  const jour = dateISO(new Date())

  // À encaisser, regroupé par patient
  const parPatient = new Map<string, Acte[]>()
  for (const a of actes.filter((x) => x.statut === 'a-payer')) parPatient.set(a.patientId, [...(parPatient.get(a.patientId) ?? []), a])
  const attente = [...parPatient.entries()].sort((a, b) => a[1][0]._id.localeCompare(b[1][0]._id))

  const duJour = paiements.filter((p) => p.date === jour).sort((a, b) => b.creeLe.localeCompare(a.creeLe))
  const total = duJour.filter((p) => !p.annulation).reduce((s, p) => s + p.montantPaye, 0)

  return (
    <div className="pile">
      {!peutEncaisser && (
        <p className="info encadre"><Lock size={18} /> Tu n'as pas le droit d'encaisser. Demande à l'administrateur (Paramètres → Droits de caisse).</p>
      )}
      <Carte titre="À encaisser" icone={Banknote}>
        {attente.length === 0 ? (
          <p className="a-venir">Rien à encaisser.</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>Patient</th><th>Prestations</th><th>Part patient</th><th></th></tr></thead>
            <tbody>
              {attente.map(([patientId, liste]) => {
                const p = annuaire.patient.get(patientId)
                return (
                  <tr key={patientId}>
                    <td><strong>{p?.nom} {p?.prenoms}</strong><br /><small>{p?.numeroDossier}{liste[0].date !== jour && ` — depuis le ${isoVersFr(liste[0].date)}`}</small></td>
                    <td>{liste.map((a) => a.nom).join(', ')}</td>
                    <td><strong>{fcfa(totaux(liste).patient)}</strong></td>
                    <td>
                      {peutEncaisser && (
                        <Link className="bouton bouton-vert petit" to={`/facturation/encaisser/${p?.numeroDossier}`}><Wallet size={16} /> Encaisser</Link>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Carte>

      <Carte
        titre={`Encaissements du jour — ${fcfa(total)}`}
        icone={ReceiptText}
        actions={<Link className="bouton bouton-secondaire" to="/facturation/cloture">Clôture de caisse</Link>}
      >
        {duJour.length === 0 ? (
          <p className="a-venir">Aucun encaissement aujourd'hui.</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>Heure</th><th>Reçu</th><th>Patient</th><th>Mode</th><th>Payé</th><th>Assureur</th><th>Caissier</th><th></th></tr></thead>
            <tbody>
              {duJour.map((pa) => {
                const p = annuaire.patient.get(pa.patientId)
                return (
                  <tr key={pa._id} className={pa.annulation ? 'ligne-annulee' : ''}>
                    <td>{pa.heure}</td>
                    <td>{pa.numeroRecu}</td>
                    <td>{p?.nom} {p?.prenoms}</td>
                    <td>{libelleMode(pa.mode)}</td>
                    <td><strong>{fcfa(pa.montantPaye)}</strong>{pa.annulation && <span className="badge badge-rdv-annule">Annulé</span>}</td>
                    <td>{pa.totalAssureur ? `${pa.assureur} : ${fcfa(pa.totalAssureur)}` : '—'}</td>
                    <td>{pa.caissier}</td>
                    <td><Link to={`/facturation/recu/${encodeURIComponent(pa._id)}`}>Reçu</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Carte>
    </div>
  )
}
