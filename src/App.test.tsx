import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
    // 4.3 : choisir son compte puis taper son code PIN
    fireEvent.click(await screen.findByRole('button', { name: /Aminata/ }))
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '9999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    expect(await screen.findByText('Code incorrect. Réessaie.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })
    expect(lien('Facturation')).toBeTruthy()
    expect(lien('Consultations')).toBeNull()
    expect(lien('Rapports')).toBeNull()
    expect(lien('Paramètres')).toBeNull()
    expect(screen.getAllByText('Aminata').length).toBeGreaterThan(0)
  })

  it('le médecin choisit son nom et ne voit pas la facturation', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Médecin/ }))
    fireEvent.click(await screen.findByRole('button', { name: /KONÉ Awa/ }))
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    expect(await screen.findByRole('navigation', { name: 'Menu principal' })).toBeTruthy()
    expect(lien('Consultations')).toBeTruthy()
    expect(lien('Facturation')).toBeNull()
    expect(screen.getAllByText(/Dr KONÉ Awa/).length).toBeGreaterThan(0)
  })

  it('une page interdite affiche « Accès non autorisé »', () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/rapports')
    expect(screen.getByRole('heading', { name: 'Accès non autorisé' })).toBeTruthy()
  })

  it('l\'administrateur voit tout et la déconnexion ramène au choix', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Administrateur/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Administrateur/ }))
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })
    fireEvent.click(lien('Rapports')!)
    expect(await screen.findByRole('heading', { name: 'Par mode de paiement' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(screen.getByText('Je suis :')).toBeTruthy()
  })

  it('la connexion reste pendant la session, mais pas l\'ancienne connexion gardée sur l\'appareil', () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'proprietaire', nom: 'Administrateur' }))
    ouvrirApp()
    expect(lien('Rapports')).toBeTruthy()
    cleanup()
    sessionStorage.clear()
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'proprietaire', nom: 'Administrateur' }))
    ouvrirApp()
    expect(screen.getByText('Je suis :')).toBeTruthy()
  })

  it('déconnexion automatique après 15 minutes sans utilisation', async () => {
    vi.useFakeTimers()
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'proprietaire', nom: 'Administrateur' }))
    ouvrirApp()
    expect(lien('Rapports')).toBeTruthy()
    await act(async () => { vi.advanceTimersByTime(14 * 60 * 1000) })
    fireEvent.pointerDown(window)
    await act(async () => { vi.advanceTimersByTime(14 * 60 * 1000) })
    expect(lien('Rapports')).toBeTruthy()
    await act(async () => { vi.advanceTimersByTime(2 * 60 * 1000) })
    expect(screen.getByText('Je suis :')).toBeTruthy()
    vi.useRealTimers()
  })
})

describe('parcours complet (accueil puis médecin)', () => {
  it('rechercher, créer un patient, l\'envoyer en file, l\'appeler et clôturer', async () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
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
    fireEvent.change(await screen.findByLabelText('Venu pour *'), { target: { value: 'consultation' } })
    fireEvent.change(await screen.findByPlaceholderText(/Fièvre depuis 3 jours/), { target: { value: 'Toux sèche' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Pneumologie' }))
    // 1.8 : une constante anormale s'affiche en rouge
    fireEvent.change(screen.getByLabelText('Température'), { target: { value: '39,6' } })
    expect(screen.getByText(/Forte fièvre/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Envoyer en file d'attente/ }))

    // 3.2 / 3.3 : on encaisse tout de suite la consultation (15 000 F, spécialiste, sans assurance)
    await screen.findByRole('heading', { name: 'Encaisser' })
    expect(screen.getByText(/À payer par le patient/).textContent).toContain('15')
    fireEvent.change(screen.getByLabelText('Montant reçu'), { target: { value: '20000' } })
    expect(screen.getByText(/Monnaie à rendre/).textContent).toMatch(/5\s?000/)
    fireEvent.click(screen.getByRole('button', { name: /^Encaisser/ }))
    expect(await screen.findByText(/Reçu REC-/)).toBeTruthy()
    fireEvent.click(lien('File d\'attente')!)

    // File d'attente : le patient y est, avec l'alerte rouge
    await screen.findByRole('heading', { name: /File d'attente des patients/ })
    const ligne = (await screen.findByText(/ZADI/)).closest('tr')!
    expect(within(ligne).getByText('En attente')).toBeTruthy()
    expect(within(ligne).getByLabelText('Constante anormale')).toBeTruthy()
  })
})

describe('espace médecin et consultation', () => {
  it('appeler le patient suivant, écrire la consultation, l\'ordonnance et clôturer', async () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'medecin', nom: 'Dr KONÉ Awa', medecinId: 'medecin:kone-awa' }))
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

describe('étape 2 : rendez-vous et notifications', () => {
  it('l\'accueil programme un RDV dans un créneau libre ; le médecin est prévenu', async () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/rendez-vous/nouveau')
    fireEvent.click(await screen.findByRole('button', { name: 'Pneumologie' }))
    // un seul médecin dans ce service : il est choisi tout seul ; on prend le dernier jour proposé
    await screen.findByLabelText('Autre date')
    const boutonsJour = document.querySelectorAll('.choix-boutons.jours button')
    fireEvent.click(boutonsJour[boutonsJour.length - 1])
    fireEvent.click(await screen.findByRole('button', { name: '15:00' }))
    fireEvent.change(screen.getByLabelText('Rechercher le patient'), { target: { value: 'Diarra' } })
    fireEvent.click(await screen.findByRole('button', { name: /DIARRA Fatou/ }))
    fireEvent.change(screen.getByPlaceholderText(/Contrôle, Suivi grossesse/), { target: { value: 'Asthme' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirmer le RDV/ }))

    // L'agenda du jour choisi montre le RDV
    expect(await screen.findByText(/Asthme/)).toBeTruthy()

    // Le Dr BAMBA voit une notification
    cleanup()
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'medecin', nom: 'Dr BAMBA Ibrahim', medecinId: 'medecin:bamba-ibrahim' }))
    ouvrirApp('/notifications')
    expect(await screen.findByText(/Nouveau RDV : DIARRA Fatou/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Notifications : 1 non lue/ })).toBeTruthy()
  })

  it('confirmer l\'arrivée d\'un patient avec RDV en un clic → constantes → file d\'attente', async () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/rendez-vous')
    const ligne = (await screen.findByText('SORO Mariam')).closest('li')!
    fireEvent.click(within(ligne).getByRole('button', { name: /Arrivé/ }))
    // Page des constantes du patient
    expect(await screen.findByRole('heading', { name: /Constantes — Suivi grossesse/ })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Température'), { target: { value: '37' } })
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer les constantes/ }))
    // Dans la file : type RDV
    cleanup()
    ouvrirApp('/file-attente')
    const l = (await screen.findByText(/SORO Mariam/)).closest('tr')!
    expect(within(l).getByText('RDV')).toBeTruthy()
    expect(within(l).getByText('En attente')).toBeTruthy()
  })

  it('le médecin annule un RDV : l\'accueil reçoit une notification', async () => {
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'medecin', nom: 'Dr KONÉ Awa', medecinId: 'medecin:kone-awa' }))
    window.confirm = () => true
    ouvrirApp('/rendez-vous')
    const ligne = (await screen.findByText('KOUAMÉ Pascal')).closest('li')!
    fireEvent.click(within(ligne).getByRole('button', { name: /Annuler le RDV/ }))
    expect(await within(ligne).findByText('Annulé')).toBeTruthy()

    cleanup()
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/notifications')
    expect(await screen.findByText(/Rendez-vous annulé : KOUAMÉ Pascal/)).toBeTruthy()
  })
})

describe('revue de sécurité : trop de codes faux', () => {
  it('après 5 codes faux, même le bon code doit attendre', async () => {
    localStorage.removeItem('medigest-essais-code')
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Infirmier/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Rose/ }))
    for (let i = 0; i < 4; i++) {
      fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '9999' } })
      fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
      expect(await screen.findByText('Code incorrect. Réessaie.')).toBeTruthy()
    }
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '9999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    expect(await screen.findByText(/Trop de codes faux. Attends 1 minute/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))
    expect(await screen.findByText(/Trop de codes faux. Attends/)).toBeTruthy()
    expect(screen.queryByText('Bienvenue sur MEDIGEST', { exact: false })).toBeNull()
    localStorage.removeItem('medigest-essais-code')
  })
})
