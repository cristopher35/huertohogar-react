import { screen } from '@testing-library/react'
import MisCompras from './MisCompras'
import { renderConProviders } from '../test-utils'
import { iniciarSesion } from '../services/authService'
import { instalarApiFalsa, bd, crearBoletaEjemplo } from '../test-api'

describe('MisCompras', () => {
  beforeEach(async () => {
    instalarApiFalsa()
    await iniciarSesion('cliente@gmail.com', 'cliente1')
  })

  it('sin compras muestra el aviso y un enlace al catálogo', async () => {
    renderConProviders(<MisCompras />)
    expect(await screen.findByText('Aún no tienes compras.')).toBeTruthy()
  })

  it('muestra cada boleta con su detalle, fecha y total', async () => {
    crearBoletaEjemplo()
    renderConProviders(<MisCompras />)
    expect(await screen.findByText('Boleta N° 1')).toBeTruthy()
    expect(screen.getByText('28-11-2026 10:15')).toBeTruthy()
    expect(screen.getByText('2 x Manzanas Fuji')).toBeTruthy()
    expect(screen.getByText('Total: $3.400')).toBeTruthy()
  })

  it('no muestra compras de otros usuarios', async () => {
    crearBoletaEjemplo('vendedor@duoc.cl')
    renderConProviders(<MisCompras />)
    expect(await screen.findByText('Aún no tienes compras.')).toBeTruthy()
  })

  it('si el backend falla muestra el error', async () => {
    bd.falloServidor = true
    renderConProviders(<MisCompras />)
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })
})
