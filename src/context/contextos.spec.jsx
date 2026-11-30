import { render } from '@testing-library/react'
import { useCarrito } from './CarritoContext'
import { useAuth } from './AuthContext'

// Componentes de prueba que usan los hooks SIN estar dentro de su provider
function UsaCarrito() {
  useCarrito()
  return null
}

function UsaAuth() {
  useAuth()
  return null
}

describe('hooks de contexto usados fuera de su provider', () => {
  beforeEach(() => {
    // React escribe el error en la consola; se silencia para no ensuciar el resultado
    spyOn(console, 'error')
  })

  it('useCarrito falla con un mensaje claro', () => {
    expect(() => render(<UsaCarrito />)).toThrowError(
      'useCarrito debe usarse dentro de CarritoProvider'
    )
  })

  it('useAuth falla con un mensaje claro', () => {
    expect(() => render(<UsaAuth />)).toThrowError('useAuth debe usarse dentro de AuthProvider')
  })
})
describe('AuthProvider y la expiración de la sesión', () => {
  it('si el cliente HTTP avisa que la sesión expiró, el menú vuelve a "Ingresar"', async () => {
    const { instalarApiFalsa } = await import('../test-api')
    const { iniciarSesion } = await import('../services/authService')
    const { EVENTO_SESION_EXPIRADA } = await import('../services/api')
    const { renderConProviders } = await import('../test-utils')
    const { default: Header } = await import('../components/Header')
    const { screen, act } = await import('@testing-library/react')

    instalarApiFalsa()
    await iniciarSesion('admin@duoc.cl', 'admin123')
    renderConProviders(<Header />)
    expect(screen.getByText('Cerrar sesión (Admin)')).toBeTruthy()

    act(() => {
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA))
    })

    expect(screen.getByText('Ingresar')).toBeTruthy()
    expect(localStorage.getItem('huertohogar_sesion')).toBeNull()
  })
})
