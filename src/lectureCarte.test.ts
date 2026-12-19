import { describe, expect, it } from 'vitest'
import { analyserCarte, corrigerChiffres, trouverAssureur, trouverDate, type LigneLue } from './lectureCarte'

// Cartes FICTIVES : aucune vraie personne.
const ASSUREURS = ['Allianz', 'NSIA Assurances', 'MUGEFCI', 'Sanlam', 'AXA', 'SUNU Assurances']
const AUJOURDHUI = new Date('2026-12-19T12:00:00Z')
const lignes = (texte: string, confiance = 90): LigneLue[] => texte.trim().split('\n').map((t) => ({ texte: t.trim(), confiance }))

describe('trouverDate', () => {
  it('lit les formats courants', () => {
    expect(trouverDate('Né le 12/03/1985', AUJOURDHUI)).toBe('1985-03-12')
    expect(trouverDate('05.11.1990', AUJOURDHUI)).toBe('1990-11-05')
    expect(trouverDate('3 MARS 1978', AUJOURDHUI)).toBe('1978-03-03')
    expect(trouverDate('1O/O4/2OO1', AUJOURDHUI)).toBe('2001-04-10')
  })
  it('refuse les dates impossibles ou dans le futur', () => {
    expect(trouverDate('31/02/1990', AUJOURDHUI)).toBeNull()
    expect(trouverDate('01/01/2030', AUJOURDHUI)).toBeNull()
  })
})

describe('corrigerChiffres', () => {
  it('remplace les lettres confondues avec des chiffres', () => {
    expect(corrigerChiffres('8O%')).toBe('80%')
  })
})

describe('trouverAssureur', () => {
  it('reconnaît l\'assureur même en majuscules ou mal écrit autour', () => {
    expect(trouverAssureur('NSIA ASSURANCES COTE D\'IVOIRE', ASSUREURS)).toBe('NSIA Assurances')
    expect(trouverAssureur('Carte santé - ALLIANZ', ASSUREURS)).toBe('Allianz')
    expect(trouverAssureur('Mutuelle MUGEFCI', ASSUREURS)).toBe('MUGEFCI')
    expect(trouverAssureur('Société inconnue', ASSUREURS)).toBeNull()
  })
})

describe('analyserCarte : carte d\'assurance', () => {
  it('lit une carte avec « Nom et prénoms »', () => {
    const r = analyserCarte(lignes(`
      NSIA ASSURANCES
      CARTE SANTE
      Nom et Prénoms : KOUADIO Aya Mireille
      Date de naissance : 14/07/1988
      N° Adhérent : NS-2024-001578
      Taux de couverture : 80 %
      Valable jusqu'au 31/12/2026
    `), ASSUREURS, AUJOURDHUI)
    expect(r.assureur?.valeur).toBe('NSIA Assurances')
    expect(r.nom).toEqual({ valeur: 'KOUADIO', sur: true })
    expect(r.prenoms).toEqual({ valeur: 'Aya Mireille', sur: true })
    expect(r.dateNaissance).toEqual({ valeur: '1988-07-14', sur: true })
    expect(r.numeroCarte).toEqual({ valeur: 'NS-2024-001578', sur: true })
    expect(r.taux).toEqual({ valeur: '80', sur: true })
  })

  it('ne confond pas l\'intitulé « Assureur » avec le nom', () => {
    const r = analyserCarte(lignes(`
      Assureur : ALLIANZ
      Assuré : TRAORE Ibrahim
      Matricule 458 221 A
    `), ASSUREURS, AUJOURDHUI)
    expect(r.nom?.valeur).toBe('TRAORE')
    expect(r.prenoms?.valeur).toBe('Ibrahim')
    expect(r.numeroCarte?.valeur).toBe('458 221 A')
  })

  it('transforme le ticket modérateur en taux de prise en charge', () => {
    const r = analyserCarte(lignes('Ticket modérateur : 20%'), ASSUREURS, AUJOURDHUI)
    expect(r.taux).toEqual({ valeur: '80', sur: true })
  })

  it('marque « pas sûr » ce qui est trouvé sans intitulé ou mal lu', () => {
    const r = analyserCarte(lignes(`
      MUGEFCI
      Nom : YAO
      Prénoms : Kouamé
      02/09/1975
      Validité 01/01/2026
      70%
    `, 95).map((l, i) => (i === 1 ? { ...l, confiance: 40 } : l)), ASSUREURS, AUJOURDHUI)
    expect(r.nom).toEqual({ valeur: 'YAO', sur: false }) // ligne mal lue
    expect(r.prenoms).toEqual({ valeur: 'Kouamé', sur: true })
    expect(r.dateNaissance).toEqual({ valeur: '1975-09-02', sur: false }) // date seule, pas la validité
    expect(r.taux).toEqual({ valeur: '70', sur: false })
  })
})

describe('analyserCarte : pièce d\'identité', () => {
  it('lit une CNI où les valeurs sont sous les intitulés', () => {
    const r = analyserCarte(lignes(`
      REPUBLIQUE DE COTE D'IVOIRE
      CARTE NATIONALE D'IDENTITE
      Nom
      BAMBA
      Prénoms
      SEYDOU ALI
      Sexe
      M
      Date de naissance
      21 05 1992
      Né le 21/05/1992 à BOUAKE
      N° CI004512378
      Date d'expiration 20/05/2030
    `), ASSUREURS, AUJOURDHUI)
    expect(r.nom?.valeur).toBe('BAMBA')
    expect(r.prenoms?.valeur).toBe('Seydou Ali')
    expect(r.sexe?.valeur).toBe('M')
    expect(r.dateNaissance?.valeur).toBe('1992-05-21')
    expect(r.numeroPiece?.valeur).toBe('CI004512378')
    expect(r.assureur).toBeUndefined()
  })

  it('reconnaît « Féminin » et le téléphone', () => {
    const r = analyserCarte(lignes(`
      Sexe : Féminin
      Tél : 07 07 45 12 89
    `), ASSUREURS, AUJOURDHUI)
    expect(r.sexe?.valeur).toBe('F')
    expect(r.telephone).toEqual({ valeur: '0707451289', sur: true })
  })

  it('renvoie un résultat vide si rien n\'est lisible', () => {
    expect(analyserCarte(lignes('~~ ## ..'), ASSUREURS, AUJOURDHUI)).toEqual({})
  })
})

describe('analyserCarte : sexe sur la même ligne', () => {
  it('lit « Sexe : F »', () => {
    expect(analyserCarte(lignes('Sexe : F\nTaille 1,65'), [], AUJOURDHUI).sexe?.valeur).toBe('F')
  })
})
