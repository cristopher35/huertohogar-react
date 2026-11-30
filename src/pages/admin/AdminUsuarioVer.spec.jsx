import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import AdminUsuarioVer from './AdminUsuarioVer'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd } from '../../test-api'

async function dibujar(run) {
  await iniciarSesion('admin@duoc.cl', 'admin123')
  return renderConProviders(
    <Routes>
      <Route path="/admin/usuarios/:run" element={<AdminUsuarioVer />} />
    </Routes>,
    { ruta: `/admin/usuarios/${run}` }
  )
}

describe('AdminUsuarioVer', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('muestra la ficha del usuario traída del backend', async () => {
    await dibujar('111111111')
    expect(await screen.findByRole('heading', { level: 1, name: 'Admin HuertoHogar' })).toBeTruthy()
    expect(screen.getByText('111111111')).toBeTruthy()
    expect(screen.getByText('admin@duoc.cl')).toBeTruthy()
    expect(screen.getByText('Administrador')).toBeTruthy()
  })

  it('los datos opcionales vacíos aparecen como "No especificada"', async () => {
    await dibujar('111111111')
    await screen.findByRole('heading', { level: 1, name: 'Admin HuertoHogar' })
    expect(screen.getAllByText('No especificada').length).toBe(3)
  })

  it('con un RUN que no existe muestra el aviso y un enlace para volver', async () => {
    await dibujar('999999999')
    expect(await screen.findByText('Usuario no encontrado')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Volver a usuarios' }).getAttribute('href')).toBe('/admin/usuarios')
  })

  it('si el backend falla muestra el error', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    bd.falloServidor = true
    renderConProviders(
      <Routes>
        <Route path="/admin/usuarios/:run" element={<AdminUsuarioVer />} />
      </Routes>,
      { ruta: '/admin/usuarios/111111111' }
    )
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })

  it('el botón Editar lleva al formulario de ese usuario', async () => {
    await dibujar('222222222')
    expect((await screen.findByRole('link', { name: 'Editar' })).getAttribute('href')).toBe('/admin/usuarios/222222222/editar')
  })
})
