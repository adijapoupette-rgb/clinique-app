// Formats de date et d'heure utilisés dans toute l'app (français, Côte d'Ivoire).

const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

const deuxChiffres = (n: number) => String(n).padStart(2, '0')

/** « Samedi 19 décembre 2026 » (barre du haut) */
export function dateLongue(d: Date): string {
  return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`
}

/** « 19/12/2026 » (format jj/mm/aaaa) */
export function dateCourte(d: Date): string {
  return `${deuxChiffres(d.getDate())}/${deuxChiffres(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** « 09:05 » */
export function heure(d: Date): string {
  return `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`
}
