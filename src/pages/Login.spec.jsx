import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Login from './Login'
import { renderConProviders } from '../test-utils'
import { instalarApiFalsa, bd } from '../test-api'
import { obtenerTokens } from '../services/api'
import { MSG_CORREO, MSG_PASSWORD } from '../utils/validaciones'

// Se dibuja el Login junto a pantallas falsas para comprobar a dónde navega
function dibujarLogin(estado) {
  return renderConProviders(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<p>Pantalla de inicio</p>} />
      <Route path="/admin" element={<p>Panel de administración</p>} />
      <Route path="/carrito" element={<p>Pantalla del carrito</p>} />
    </Routes>,
    { ruta: '/login', estado }
  )
}

function escribir(correo, password) {
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: correo } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: password } })
}

function enviar() {
  fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
}

describe('Login', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('los campos son controlados: reflejan lo que se escribe', () => {
    dibujarLogin()
    escribir('ana@gmail.com', 'clave1')
    expect(screen.getByLabelText('Correo').value).toBe('ana@gmail.com')
    expect(screen.getByLabelText('Contraseña').value).toBe('clave1')
  })

  it('al enviar vacío muestra los dos errores de validación y no llama al backend', () => {
    dibujarLogin()
    enviar()
    expect(screen.getByText(MSG_CORREO)).toBeTruthy()
    expect(screen.getByText(MSG_PASSWORD)).toBeTruthy()
    expect(screen.getByLabelText('Correo').classList.contains('is-invalid')).toBe(true)
    expect(window.fetch).not.toHaveBeenCalled()
  })

  it('rechaza un correo de un dominio no permitido', () => {
    dibujarLogin()
    escribir('ana@hotmail.com', 'clave1')
    enviar()
    expect(screen.getByText(MSG_CORREO)).toBeTruthy()
  })

  it('con credenciales incorrectas (401) muestra el error y no navega', async () => {
    dibujarLogin()
    escribir('cliente@gmail.com', 'incorrecta')
    enviar()
    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeTruthy()
    expect(screen.queryByText('Pantalla de inicio')).toBeNull()
  })

  it('si el backend está apagado muestra un aviso', async () => {
    bd.sinConexion = true
    dibujarLogin()
    escribir('cliente@gmail.com', 'cliente1')
    enviar()
    expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeTruthy()
  })

  it('un cliente que ingresa es llevado a la tienda', async () => {
    dibujarLogin()
    escribir('cliente@gmail.com', 'cliente1')
    enviar()
    expect(await screen.findByText('Pantalla de inicio')).toBeTruthy()
  })

  it('si venía del carrito, vuelve al carrito al ingresar', async () => {
    dibujarLogin({ desde: '/carrito' })
    escribir('cliente@gmail.com', 'cliente1')
    enviar()
    expect(await screen.findByText('Pantalla del carrito')).toBeTruthy()
  })

  it('un administrador que ingresa es llevado al panel y queda con sesión y JWT', async () => {
    dibujarLogin()
    escribir('admin@duoc.cl', 'admin123')
    enviar()
    expect(await screen.findByText('Panel de administración')).toBeTruthy()
    expect(localStorage.getItem('huertohogar_sesion')).toContain('Administrador')
    expect(obtenerTokens().accessToken.split('.').length).toBe(3)
  })
})
