import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { FournisseurUtilisateur } from './utilisateur'

afterEach(cleanup)

function ouvrirApp(chemin = '/') {
  render(
    <FournisseurUtilisateur>
      <MemoryRouter initialEntries={[chemin]}>
        <Cadre />
      </MemoryRouter>
    </FournisseurUtilisateur>,
  )
}

const lien = (nom: string) => {
  const menu = screen.queryByRole('navigation', { name: 'Menu principal' })
  return menu ? within(menu).queryByRole('link', { name: nom }) : null
}

describe('choix de l\'utilisateur et droits', () => {
  it('demande « Je suis : » au démarrage', () => {
    ouvrirApp()
    expect(screen.getByText('Je suis :')).toBeTruthy()
    expect(lien('Accueil')).toBeNull()
  })

  it('l\'accueil ne voit pas Consultations, Rapports ni Paramètres', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Accueil/ }))
    await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })
    expect(lien('Facturation')).toBeTruthy()
    expect(lien('Consultations')).toBeNull()
    expect(lien('Rapports')).toBeNull()
    expect(lien('Paramètres')).toBeNull()
    expect(screen.getAllByText('Agent d\'accueil').length).toBeGreaterThan(0)
  })

  it('le médecin choisit son nom et ne voit pas la facturation', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Médecin/ }))
    fireEvent.click(await screen.findByRole('button', { name: /KONÉ Awa/ }))
    expect(lien('Consultations')).toBeTruthy()
    expect(lien('Facturation')).toBeNull()
    expect(screen.getAllByText(/Dr KONÉ Awa/).length).toBeGreaterThan(0)
  })

  it('une page interdite affiche « Accès non autorisé »', () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/rapports')
    expect(screen.getByRole('heading', { name: 'Accès non autorisé' })).toBeTruthy()
  })

  it('le propriétaire voit tout et la déconnexion ramène au choix', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })
    fireEvent.click(lien('Rapports')!)
    expect(screen.getByRole('heading', { name: 'Rapports' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(screen.getByText('Je suis :')).toBeTruthy()
  })

  it('le choix reste après fermeture de l\'app', () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'proprietaire', nom: 'Propriétaire' }))
    ouvrirApp()
    expect(lien('Rapports')).toBeTruthy()
  })
})

describe('parcours complet (accueil puis médecin)', () => {
  it('rechercher, créer un patient, l\'envoyer en file, l\'appeler et clôturer', async () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/patients')

    // 1.3 : recherche sans résultat
    const recherche = await screen.findByLabelText('Rechercher un patient')
    fireEvent.change(recherche, { target: { value: 'ZADI Paul' } })
    fireEvent.click(await screen.findByRole('link', { name: /Créer ce patient/ }))

    // 1.4 / 1.5 : formulaire (nom repris de la recherche)
    expect((await screen.findByDisplayValue('ZADI')) as HTMLInputElement).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Homme' }))
    fireEvent.click(screen.getByRole('button', { name: 'Âge seulement' }))
    fireEvent.change(screen.getByLabelText('Âge'), { target: { value: '42' } })
    fireEvent.change(screen.getByPlaceholderText('07 07 12 34 56'), { target: { value: '05 44 33 22 11' } })
    fireEvent.click(screen.getByRole('button', { name: /Sans document/ }))
    fireEvent.click(screen.getByRole('button', { name: /Créer le dossier/ }))

    // Fiche du nouveau patient : n° de dossier suivant
    expect(await screen.findByText(/MED-000021/)).toBeTruthy()

    // 1.7 : arrivée sans RDV
    fireEvent.click(screen.getByRole('link', { name: /Enregistrer l'arrivée/ }))
    fireEvent.change(await screen.findByPlaceholderText(/Fièvre depuis 3 jours/), { target: { value: 'Toux sèche' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Pneumologie' }))
    // 1.8 : une constante anormale s'affiche en rouge
    fireEvent.change(screen.getByLabelText('Température'), { target: { value: '39,6' } })
    expect(screen.getByText(/Forte fièvre/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Envoyer en file d'attente/ }))

    // File d'attente : le patient y est, avec l'alerte rouge
    await screen.findByRole('heading', { name: /File d'attente des patients/ })
    const ligne = (await screen.findByText(/ZADI/)).closest('tr')!
    expect(within(ligne).getByText('En attente')).toBeTruthy()
    expect(within(ligne).getByLabelText('Constante anormale')).toBeTruthy()
  })
})

describe('espace médecin et consultation', () => {
  it('appeler le patient suivant, écrire la consultation, l\'ordonnance et clôturer', async () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'medecin', nom: 'Dr KONÉ Awa', medecinId: 'medecin:kone-awa' }))
    ouvrirApp('/')

    // 1.10 : patient suivant = BAH Mohamed (arrivé le premier)
    const carte = (await screen.findByRole('heading', { name: /Patient suivant/ })).closest('section')!
    expect(within(carte).getByText(/BAH/)).toBeTruthy()
    fireEvent.click(within(carte).getByRole('button', { name: /Appeler/ }))

    // 1.11 : consultation, constantes avec alerte (38,9 °C)
    await screen.findByRole('heading', { name: /Examen clinique et diagnostic/ })
    expect(screen.getAllByText('Fièvre').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByPlaceholderText('Écrire ou choisir…'), { target: { value: 'Paludisme simple' } })
    fireEvent.click(screen.getByRole('button', { name: 'Goutte épaisse / TDR paludisme' }))
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un médicament/ }))
    fireEvent.change(screen.getByLabelText('Médicament 1'), { target: { value: 'Artéméther-luméfantrine 80/480' } })
    fireEvent.change(screen.getByLabelText('Posologie 1'), { target: { value: '1 cp matin et soir pendant 3 jours' } })

    // 1.12 : ordonnance
    fireEvent.click(screen.getByRole('button', { name: /Ordonnance/ }))
    expect(await screen.findByText('Artéméther-luméfantrine 80/480')).toBeTruthy()
    const whatsapp = screen.getByRole('link', { name: /WhatsApp/ }) as HTMLAnchorElement
    expect(whatsapp.href).toContain('https://wa.me/225')
    expect(decodeURIComponent(whatsapp.href)).toContain('Artéméther')
    fireEvent.click(screen.getByRole('button', { name: /Retour/ }))

    // Clôturer → retour à l'espace médecin, le patient suivant est LOUA Flora
    fireEvent.click(await screen.findByRole('button', { name: /Clôturer la consultation/ }))
    const suivant = (await screen.findByRole('heading', { name: /Patient suivant/ })).closest('section')!
    expect(within(suivant).getByText(/LOUA/)).toBeTruthy()
  })
})
