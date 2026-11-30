import { screen, fireEvent } from '@testing-library/react'
import AdminUsuarios from './AdminUsuarios'
import { renderConProviders, esperarQue } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd } from '../../test-api'

const contarFilas = () => screen.getAllByRole('row').length - 1

async function dibujar() {
  await iniciarSesion('admin@duoc.cl', 'admin123')
  renderConProviders(<AdminUsuarios />)
  await screen.findByText('Admin HuertoHogar')
}

describe('AdminUsuarios', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('lista los 3 usuarios del backend con su nombre completo y su correo', async () => {
    await dibujar()
    expect(contarFilas()).toBe(3)
    expect(screen.getByText('Vendedor Demo')).toBeTruthy()
    expect(screen.getByText('cliente@gmail.com')).toBeTruthy()
  })

  it('muestra el enlace "Nuevo usuario"', async () => {
    await dibujar()
    expect(screen.getByRole('link', { name: 'Nuevo usuario' }).getAttribute('href')).toBe('/admin/usuarios/nuevo')
  })

  it('los enlaces de cada fila usan el RUN del usuario', async () => {
    await dibujar()
    expect(screen.getAllByRole('link', { name: 'Ver' })[0].getAttribute('href')).toBe('/admin/usuarios/111111111')
    expect(screen.getAllByRole('link', { name: 'Editar' })[1].getAttribute('href')).toBe('/admin/usuarios/222222222/editar')
  })

  it('no permite eliminar la propia cuenta, pero sí las demás', async () => {
    await dibujar()
    const botones = screen.getAllByRole('button', { name: 'Eliminar' })
    expect(botones[0].disabled).toBe(true)
    expect(botones[0].getAttribute('title')).toBe('No puedes eliminar tu propia cuenta')
    expect(botones[1].disabled).toBe(false)
    expect(botones[2].disabled).toBe(false)
  })

  it('al confirmar, elimina al usuario en el backend y recarga la lista', async () => {
    const confirmar = spyOn(window, 'confirm').and.returnValue(true)
    await dibujar()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[1])
    expect(confirmar).toHaveBeenCalledWith('¿Eliminar a Vendedor Demo?')
    await esperarQue(() => contarFilas() === 2)
    expect(contarFilas()).toBe(2)
    expect(bd.usuarios.some((u) => u.run === '222222222')).toBe(false)
  })

  it('si el backend rechaza la eliminación, muestra el motivo', async () => {
    spyOn(window, 'confirm').and.returnValue(true)
    await dibujar()
    bd.falloServidor = true
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[1])
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })

  it('si se cancela la confirmación, no elimina a nadie', async () => {
    spyOn(window, 'confirm').and.returnValue(false)
    await dibujar()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[1])
    expect(contarFilas()).toBe(3)
    expect(bd.usuarios.length).toBe(3)
  })
})
