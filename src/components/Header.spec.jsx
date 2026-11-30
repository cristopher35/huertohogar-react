import { screen, fireEvent } from '@testing-library/react'
import Header from './Header'
import { renderConProviders, MANZANAS } from '../test-utils'
import { agregarAlCarrito } from '../services/carritoService'
import { iniciarSesion } from '../services/authService'
import { instalarApiFalsa } from '../test-api'

describe('Header', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('sin sesión muestra "Ingresar" y no muestra "Panel" ni "Mis compras"', () => {
    renderConProviders(<Header />)
    expect(screen.getByText('Ingresar')).toBeTruthy()
    expect(screen.queryByText('Panel')).toBeNull()
    expect(screen.queryByText('Mis compras')).toBeNull()
  })

  it('el contador del carrito refleja las unidades guardadas', () => {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito({ id: 'VR001', nombre: 'Zanahorias', precio: 900 }, 1)
    renderConProviders(<Header />)
    expect(screen.getByText('3')).toBeTruthy()
  })

  it('el menú móvil se abre y se cierra con el botón (estado)', () => {
    const { container } = renderConProviders(<Header />)
    const menu = container.querySelector('.navbar-collapse')
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(menu.classList.contains('show')).toBe(false)
    fireEvent.click(boton)
    expect(menu.classList.contains('show')).toBe(true)
    fireEvent.click(boton)
    expect(menu.classList.contains('show')).toBe(false)
  })

  it('un cliente con sesión ve su nombre y "Mis compras", pero no "Panel"', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    renderConProviders(<Header />)
    expect(screen.getByText(/Cerrar sesión \(/)).toBeTruthy()
    expect(screen.getByText('Mis compras')).toBeTruthy()
    expect(screen.queryByText('Panel')).toBeNull()
  })

  it('un administrador con sesión ve el enlace "Panel"', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    renderConProviders(<Header />)
    expect(screen.getByText('Panel')).toBeTruthy()
  })

  it('al cerrar sesión vuelve a aparecer "Ingresar" y se borran los tokens', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    renderConProviders(<Header />)
    fireEvent.click(screen.getByText(/Cerrar sesión \(/))
    expect(screen.getByText('Ingresar')).toBeTruthy()
    expect(localStorage.getItem('huertohogar_sesion')).toBeNull()
    expect(localStorage.getItem('huertohogar_tokens')).toBeNull()
  })
})
