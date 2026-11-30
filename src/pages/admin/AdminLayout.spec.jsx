import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import AdminInicio from './AdminInicio'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion, sesionActual } from '../../services/authService'
import { instalarApiFalsa } from '../../test-api'

// El layout se dibuja con una página hija (Outlet) y pantallas falsas de tienda y login
function dibujar() {
  return renderConProviders(
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminInicio />} />
      </Route>
      <Route path="/" element={<p>Pantalla de la tienda</p>} />
      <Route path="/login" element={<p>Pantalla de login</p>} />
    </Routes>,
    { ruta: '/admin' }
  )
}

const comoAdmin = () => iniciarSesion('admin@duoc.cl', 'admin123')
const comoVendedor = () => iniciarSesion('vendedor@duoc.cl', 'vend1234')

describe('AdminLayout y AdminInicio', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('sin sesión no dibuja nada', () => {
    const { container } = dibujar()
    expect(container.querySelector('aside')).toBeNull()
  })

  it('muestra el tipo y el nombre de quien tiene la sesión', async () => {
    await comoAdmin()
    dibujar()
    expect(screen.getByText('Administrador')).toBeTruthy()
  })

  it('muestra la página hija dentro del panel (Outlet) con el saludo', async () => {
    await comoAdmin()
    dibujar()
    expect(screen.getByRole('heading', { level: 1, name: '¡Hola Admin!' })).toBeTruthy()
  })

  it('el administrador ve Inicio, Productos, Órdenes y Usuarios', async () => {
    await comoAdmin()
    dibujar()
    expect(screen.getByRole('link', { name: 'Inicio' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Productos/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Órdenes/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Usuarios/ }).length).toBe(2) // menú + tarjeta
    expect(screen.getByText(/gestionar el catálogo de productos, las órdenes y los usuarios/)).toBeTruthy()
  })

  it('el vendedor ve Productos y Órdenes, pero no Usuarios', async () => {
    await comoVendedor()
    dibujar()
    expect(screen.getAllByRole('link', { name: /Productos/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Órdenes/ }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('link', { name: /Usuarios/ })).toBeNull()
    expect(screen.getByText(/consultar el catálogo de productos y las órdenes/)).toBeTruthy()
  })

  it('"Volver a la tienda" enlaza a la página principal', async () => {
    await comoAdmin()
    dibujar()
    expect(screen.getByRole('link', { name: 'Volver a la tienda' }).getAttribute('href')).toBe('/')
  })

  it('"Cerrar sesión" borra la sesión y lleva al login', async () => {
    await comoAdmin()
    dibujar()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(screen.getByText('Pantalla de login')).toBeTruthy()
    expect(sesionActual()).toBeNull()
  })
})
