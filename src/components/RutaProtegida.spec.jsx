import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import RutaProtegida from './RutaProtegida'
import { renderConProviders } from '../test-utils'
import { iniciarSesion } from '../services/authService'
import { instalarApiFalsa } from '../test-api'

// Zona protegida, tienda y login falsos, para ver a dónde llega cada usuario
function dibujar(roles) {
  return renderConProviders(
    <Routes>
      <Route element={<RutaProtegida roles={roles} />}>
        <Route path="/admin" element={<p>Zona protegida</p>} />
      </Route>
      <Route path="/login" element={<p>Pantalla de login</p>} />
      <Route path="/" element={<p>Pantalla de la tienda</p>} />
    </Routes>,
    { ruta: '/admin' }
  )
}

describe('RutaProtegida', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('sin sesión redirige al login', () => {
    dibujar(['Administrador'])
    expect(screen.getByText('Pantalla de login')).toBeTruthy()
    expect(screen.queryByText('Zona protegida')).toBeNull()
  })

  it('un cliente no puede entrar a una zona de administración (va a la tienda)', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    dibujar(['Administrador', 'Vendedor'])
    expect(screen.getByText('Pantalla de la tienda')).toBeTruthy()
    expect(screen.queryByText('Zona protegida')).toBeNull()
  })

  it('un vendedor no puede entrar a una zona solo de administrador', async () => {
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    dibujar(['Administrador'])
    expect(screen.getByText('Pantalla de la tienda')).toBeTruthy()
  })

  it('un vendedor sí entra si su rol está permitido', async () => {
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    dibujar(['Administrador', 'Vendedor'])
    expect(screen.getByText('Zona protegida')).toBeTruthy()
  })

  it('un administrador entra a la zona protegida', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    dibujar(['Administrador'])
    expect(screen.getByText('Zona protegida')).toBeTruthy()
  })

  it('si el backend invalida el token al recargar, saca al usuario de la zona protegida', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    localStorage.setItem('huertohogar_tokens', JSON.stringify({ accessToken: 'x.y.z', refreshToken: 'x.y.z' }))
    dibujar(['Administrador'])
    expect(await screen.findByText('Pantalla de login')).toBeTruthy()
  })
})
