// Petits outils React pour lire la base et se mettre à jour tout seul quand elle change.
import { useEffect, useState } from 'react'
import { abonner, lister, obtenir, preparerBase } from './base'
import type { Document, Medecin, Patient, Service } from './types'

/** Tous les documents d'un type. null pendant le chargement. */
export function useListe<T extends Document>(prefixe: string): T[] | null {
  const [liste, setListe] = useState<T[] | null>(null)
  useEffect(() => {
    let actif = true
    const charger = () =>
      preparerBase()
        .then((db) => lister<T>(db, prefixe))
        .then((l) => actif && setListe(l))
        .catch((e) => console.error(e))
    charger()
    const desabonner = abonner(charger)
    return () => {
      actif = false
      desabonner()
    }
  }, [prefixe])
  return liste
}

/** Un document. undefined pendant le chargement, null s'il n'existe pas. */
export function useDocument<T extends Document>(id: string | undefined): T | null | undefined {
  const [doc, setDoc] = useState<T | null | undefined>(undefined)
  useEffect(() => {
    if (!id) {
      setDoc(null)
      return
    }
    let actif = true
    const charger = () =>
      preparerBase()
        .then((db) => obtenir<T>(db, id))
        .then((d) => actif && setDoc(d))
        .catch((e) => console.error(e))
    charger()
    const desabonner = abonner(charger)
    return () => {
      actif = false
      desabonner()
    }
  }, [id])
  return doc
}

/** Services, médecins et patients, avec accès rapide par identifiant. */
export function useAnnuaire() {
  const services = useListe<Service>('service')
  const medecins = useListe<Medecin>('medecin')
  const patients = useListe<Patient>('patient')
  const pret = services !== null && medecins !== null && patients !== null
  const parId = <T extends { _id: string }>(l: T[] | null) => new Map((l ?? []).map((x) => [x._id, x]))
  return {
    pret,
    services: services ?? [],
    medecins: medecins ?? [],
    patients: patients ?? [],
    service: parId(services),
    medecin: parId(medecins),
    patient: parId(patients),
  }
}

export const nomMedecin = (m?: Medecin) => (m ? `${m.titre} ${m.nom} ${m.prenoms}` : '—')
