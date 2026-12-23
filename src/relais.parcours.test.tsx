import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

describe('relier un appareil au relais', () => {
  it('l\'écran de démarrage propose de relier l\'appareil, sans se connecter', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Relier cet appareil au relais/ }))
    expect(await screen.findByRole('button', { name: /Scanner le QR code du relais/ })).toBeTruthy()
    expect(screen.getByLabelText('Adresse du relais')).toBeTruthy()
  })

  it('le lien du QR code remplit l\'adresse et le code', () => {
    ouvrirApp('/relier?r=192.168.1.10&c=K7MPQ4XZ')
    expect((screen.getByLabelText('Adresse du relais') as HTMLInputElement).value).toBe('192.168.1.10')
    expect((screen.getByLabelText('Code du relais') as HTMLInputElement).value).toBe('K7MP-Q4XZ')
  })

  it('un code mal tapé est expliqué simplement', () => {
    ouvrirApp('/relier')
    fireEvent.change(screen.getByLabelText('Adresse du relais'), { target: { value: '192.168.1.10' } })
    fireEvent.change(screen.getByLabelText('Code du relais'), { target: { value: 'ABC' } })
    fireEvent.click(screen.getByRole('button', { name: /^Relier$/ }))
    expect(screen.getByRole('alert').textContent).toContain('8 caractères')
  })

  it('l\'écran du PC relais affiche l\'adresse et le code à taper', () => {
    ouvrirApp('/relais-ecran?r=192.168.1.10&c=K7MPQ4XZ')
    expect(screen.getByText('Le relais MEDIGEST est prêt', { exact: false })).toBeTruthy()
    expect(screen.getByText('192.168.1.10')).toBeTruthy()
    expect(screen.getByText('K7MP-Q4XZ')).toBeTruthy()
  })
})
