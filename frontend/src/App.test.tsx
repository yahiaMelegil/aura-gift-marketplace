import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the brand heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'AURA' })).toBeInTheDocument()
  })

  it('renders the call to action button', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Shop gifts' })).toBeInTheDocument()
  })
})
