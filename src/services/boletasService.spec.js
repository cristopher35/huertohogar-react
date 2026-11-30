import {
  crearBoleta,
  obtenerMisBoletas,
  obtenerBoletas,
  obtenerBoleta,
  cambiarEstadoBoleta,
} from './boletasService'
import { iniciarSesion } from './authService'
import { instalarApiFalsa, bd, llamadas, crearBoletaEjemplo } from '../test-api'

describe('boletasService', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('envía solo código y cantidad; el total lo calcula el backend', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    const boleta = await crearBoleta([{ id: 'FR001', nombre: 'Manzanas', precio: 1, cantidad: 2 }])
    expect(llamadas.at(-1).cuerpo).toEqual({ items: [{ idProducto: 'FR001', cantidad: 2 }] })
    expect(boleta.total).toBe(2400)
    expect(bd.productos.find((p) => p.id === 'FR001').stock).toBe(148)
  })

  it('sin sesión no se puede comprar (401)', async () => {
    await expectAsync(crearBoleta([{ id: 'FR001', cantidad: 1 }])).toBeRejectedWith(
      jasmine.objectContaining({ estado: 401 })
    )
  })

  it('con stock insuficiente el backend responde 400 con el motivo', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    await expectAsync(crearBoleta([{ id: 'PO001', cantidad: 999 }])).toBeRejectedWithError(/Stock insuficiente/)
  })

  it('el cliente ve sus compras pero no todas las órdenes', async () => {
    crearBoletaEjemplo()
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    expect((await obtenerMisBoletas()).length).toBe(1)
    await expectAsync(obtenerBoletas()).toBeRejectedWith(jasmine.objectContaining({ estado: 403 }))
  })

  it('el vendedor ve las órdenes y su detalle', async () => {
    const ejemplo = crearBoletaEjemplo()
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    expect((await obtenerBoletas()).length).toBe(1)
    expect((await obtenerBoleta(ejemplo.id)).total).toBe(3400)
    expect(await obtenerBoleta(999)).toBeNull()
  })

  it('el vendedor no puede cambiar el estado (403) pero el administrador sí', async () => {
    const ejemplo = crearBoletaEjemplo()
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    await expectAsync(cambiarEstadoBoleta(ejemplo.id, 'DESPACHADA')).toBeRejectedWith(
      jasmine.objectContaining({ estado: 403 })
    )
    await iniciarSesion('admin@duoc.cl', 'admin123')
    expect((await cambiarEstadoBoleta(ejemplo.id, 'DESPACHADA')).estado).toBe('DESPACHADA')
  })

  it('otros errores al pedir una orden se propagan', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    bd.falloServidor = true
    await expectAsync(obtenerBoleta(1)).toBeRejected()
  })
})
