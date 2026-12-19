import { describe, expect, it } from 'vitest'
import { allergiesConnues, controlerOrdonnance, doseParJourMg, estEnceinte, prisesParJour, reconnaitre, type ContexteOrdonnance } from './controleOrdonnance'

const adulte: ContexteOrdonnance = { age: 35, poids: 70, enceinte: false, antecedents: '' }
const L = (medicament: string, posologie = '') => ({ medicament, posologie })
const messages = (l: ReturnType<typeof controlerOrdonnance>) => l.map((a) => `${a.gravite}: ${a.message}`)

describe('reconnaitre', () => {
  it('par le nom de marque ou la DCI', () => {
    expect(reconnaitre('Doliprane 500 mg')?.id).toBe('paracetamol')
    expect(reconnaitre('AUGMENTIN 1g')?.id).toBe('amox-clav')
    expect(reconnaitre('Dafalgan codéine')?.id).toBe('codeine')
    expect(reconnaitre('Vitamine C')).toBeNull()
  })
})

describe('calcul de la dose par jour', () => {
  it('prises par jour', () => {
    expect(prisesParJour('1 cp 3 fois par jour pendant 5 jours')).toBe(3)
    expect(prisesParJour('1 cp x 2/j')).toBe(2)
    expect(prisesParJour('1 cp matin et soir')).toBe(2)
    expect(prisesParJour('toutes les 6 h')).toBe(4)
    expect(prisesParJour('1 cp/j')).toBe(1)
    expect(prisesParJour('si douleur')).toBeNull()
  })
  it('comprimés, sirop, cuillère, dose écrite en mg', () => {
    expect(doseParJourMg(L('Paracétamol 500 mg', '2 cp 3 fois par jour'))).toBe(3000)
    expect(doseParJourMg(L('Amoxicilline sirop 250 mg/5 ml', '5 ml 3 fois par jour'))).toBe(750)
    expect(doseParJourMg(L('Amoxicilline sirop 250 mg/5 ml', '2 cuillères 2 fois par jour'))).toBe(1000)
    expect(doseParJourMg(L('Ibuprofène', '400 mg 3 fois par jour'))).toBe(1200)
    expect(doseParJourMg(L('Paracétamol 1 g', '1 cp 4 fois par jour'))).toBe(4000)
    expect(doseParJourMg(L('Paracétamol', '1 cp 3 fois par jour'))).toBeNull() // dosage inconnu
  })
})

describe('allergies et grossesse', () => {
  it('lit les allergies dans les antécédents', () => {
    expect(allergiesConnues('HTA. Allergie à la pénicilline.').map((a) => a.libelle)).toEqual(['pénicillines'])
    expect(allergiesConnues('Pénicilline bien tolérée')).toEqual([])
  })
  it('détecte la grossesse', () => {
    expect(estEnceinte('F', ['Consultation prénatale', ''])).toBe(true)
    expect(estEnceinte('F', ['Grossesse de 20 SA'])).toBe(true)
    expect(estEnceinte('F', ['Test de grossesse négatif'])).toBe(false)
    expect(estEnceinte('M', ['grossesse'])).toBe(false)
  })
})

describe('controlerOrdonnance', () => {
  it('ordonnance normale : aucune alerte', () => {
    expect(controlerOrdonnance([L('Artéméther-luméfantrine (Coartem)', '4 cp 2 fois par jour pendant 3 jours'), L('Paracétamol 1 g', '1 cp 3 fois par jour')], adulte)).toEqual([])
  })

  it('allergie à la pénicilline + Augmentin', () => {
    const r = controlerOrdonnance([L('Augmentin 1 g', '1 cp 2 fois par jour')], { ...adulte, antecedents: 'Allergie : pénicilline' })
    expect(r[0]).toMatchObject({ gravite: 'danger', lignes: [1] })
    expect(r[0].message).toContain('allergie connue aux pénicillines')
  })

  it('deux paracétamols (Doliprane + Efferalgan)', () => {
    const r = controlerOrdonnance([L('Doliprane 1 g', '1 cp 3 fois par jour'), L('Efferalgan 500 mg', '1 cp si fièvre')], adulte)
    expect(messages(r)).toContain('danger: Paracétamol prescrit deux fois (lignes 1 et 2) : risque de surdosage')
  })

  it('anti-inflammatoire + anticoagulant', () => {
    const r = controlerOrdonnance([L('Sintrom 4 mg', '1 cp le soir'), L('Ibuprofène 400 mg', '1 cp 3 fois par jour')], adulte)
    expect(r.some((a) => a.gravite === 'danger' && a.message.includes('saignement grave'))).toBe(true)
  })

  it('dose trop forte chez l\'enfant selon le poids', () => {
    // 12 kg, 250 mg × 4/j = 1000 mg/j = 83 mg/kg/j > 80
    const r = controlerOrdonnance([L('Paracétamol 250 mg', '1 sachet 4 fois par jour')], { age: 2, poids: 12, enceinte: false, antecedents: '' })
    expect(r[0].gravite).toBe('danger')
    expect(r[0].message).toContain('dose trop forte pour 12 kg')
    // même dose pour 20 kg : 50 mg/kg/j → pas d'alerte
    expect(controlerOrdonnance([L('Paracétamol 250 mg', '1 sachet 4 fois par jour')], { age: 5, poids: 20, enceinte: false, antecedents: '' })).toEqual([])
  })

  it('enfant non pesé : prévenir', () => {
    const r = controlerOrdonnance([L('Paracétamol 250 mg', '1 sachet 3 fois par jour')], { age: 4, enceinte: false, antecedents: '' })
    expect(r[0]).toMatchObject({ gravite: 'attention' })
    expect(r[0].message).toContain('Pèse l\'enfant')
  })

  it('médicament déconseillé à cet âge', () => {
    const r = controlerOrdonnance([L('Ciprofloxacine 500 mg', '1 cp 2 fois par jour')], { age: 9, poids: 30, enceinte: false, antecedents: '' })
    expect(r[0].message).toContain('croissance')
  })

  it('femme enceinte + anti-inflammatoire', () => {
    const r = controlerOrdonnance([L('Diclofénac 50 mg', '1 cp 2 fois par jour')], { ...adulte, enceinte: true })
    expect(r[0].message).toContain('femme enceinte')
  })

  it('dose adulte trop forte', () => {
    const r = controlerOrdonnance([L('Paracétamol 1 g', '2 cp 3 fois par jour')], adulte)
    expect(r[0].message).toContain('6000 mg par jour')
  })

  it('médicament inconnu : simple information', () => {
    expect(controlerOrdonnance([L('Vitamine C 500 mg', '1 cp par jour')], adulte)).toEqual([{ gravite: 'info', lignes: [1], message: 'Ligne 1 : médicament pas dans la liste, non contrôlé' }])
  })
})
