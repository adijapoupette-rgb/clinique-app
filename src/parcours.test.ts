import { describe, expect, it } from 'vitest'
import type { Acte } from './db/types'
import { aFaire, estExamen, etapesPassage } from './parcours'

const acte = (id: string, categorie: Acte['categorie'], statut: Acte['statut'], realise?: boolean): Acte =>
  ({ _id: `acte:${id}`, type: 'acte', passageId: 'passage:1', patientId: 'patient:MED-000001', prestationId: 'x', nom: id, categorie, prix: 1000, taux: 0, partAssureur: 0, partPatient: 1000, statut, realise, date: '2026-12-19', demandePar: 'Dr' }) as Acte

describe('parcours du patient', () => {
  it('montre les examens à payer, au labo, puis prêts', () => {
    expect(etapesPassage([acte('1', 'analyse', 'a-payer'), acte('2', 'analyse', 'a-payer')], 'passage:1')).toEqual([{ texte: '2 examens à payer', genre: 'a-payer' }])
    expect(etapesPassage([acte('1', 'analyse', 'paye')], 'passage:1')).toEqual([{ texte: 'Au labo (1)', genre: 'en-cours' }])
    expect(etapesPassage([acte('1', 'analyse', 'paye', true)], 'passage:1')).toEqual([{ texte: 'Résultats prêts', genre: 'pret' }])
    expect(etapesPassage([acte('1', 'imagerie', 'paye')], 'passage:1')).toEqual([{ texte: 'À la radio (1)', genre: 'en-cours' }])
  })

  it('montre les soins et ignore la consultation et les actes annulés', () => {
    const l = [acte('c', 'consultation', 'paye'), acte('s', 'soin', 'paye'), acte('x', 'analyse', 'annule')]
    expect(etapesPassage(l, 'passage:1')).toEqual([{ texte: 'Soins à faire (1)', genre: 'en-cours' }])
  })

  it('le labo ne reçoit que les examens payés et pas encore faits', () => {
    const l = [acte('1', 'analyse', 'a-payer'), acte('2', 'imagerie', 'paye'), acte('3', 'analyse', 'paye', true), acte('4', 'soin', 'paye')]
    expect(aFaire(l, estExamen).map((a) => a.nom)).toEqual(['2'])
  })
})
