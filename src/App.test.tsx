import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { MENU } from './menu'

afterEach(cleanup)

describe('cadre de l\'app', () => {
  it('affiche toutes les entrées du menu', () => {
    render(<MemoryRouter><Cadre /></MemoryRouter>)
    for (const e of MENU) {
      expect(screen.getByRole('link', { name: e.libelle })).toBeTruthy()
    }
    expect(screen.getByRole('link', { name: 'Déconnexion' })).toBeTruthy()
  })

  it('ouvre la bonne page quand on clique dans le menu', () => {
    render(<MemoryRouter><Cadre /></MemoryRouter>)
    fireEvent.click(screen.getByRole('link', { name: 'Facturation' }))
    expect(screen.getByRole('heading', { name: 'Facturation' })).toBeTruthy()
  })
})
