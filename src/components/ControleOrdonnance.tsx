import { AlertOctagon, AlertTriangle, Info, ShieldCheck } from 'lucide-react'
import type { AlerteOrdonnance } from '../controleOrdonnance'

/** Encadré « Contrôle de l'ordonnance » sous le traitement (aide n° 2). */
export function ControleOrdonnance({ alertes, vide }: { alertes: AlerteOrdonnance[]; vide: boolean }) {
  if (vide) return null
  const importantes = alertes.filter((a) => a.gravite !== 'info')
  return (
    <div className={`controle-ordonnance ${importantes.some((a) => a.gravite === 'danger') ? 'co-danger' : importantes.length ? 'co-attention' : 'co-ok'}`} role="status" aria-label="Contrôle de l'ordonnance">
      <strong className="co-titre">
        {importantes.length ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
        {importantes.length ? `Contrôle de l'ordonnance : ${importantes.length} point${importantes.length > 1 ? 's' : ''} à vérifier` : 'Contrôle de l\'ordonnance : rien à signaler'}
      </strong>
      {alertes.length > 0 && (
        <ul>
          {alertes.map((a, i) => (
            <li key={i} className={`coa-${a.gravite}`}>
              {a.gravite === 'danger' ? <AlertOctagon size={18} /> : a.gravite === 'attention' ? <AlertTriangle size={18} /> : <Info size={18} />}
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      )}
      <small>Aide automatique (allergies notées, doublons, associations, dose selon l'âge et le poids). C'est le médecin qui décide.</small>
    </div>
  )
}
