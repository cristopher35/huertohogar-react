import {
  obtenerProductos,
  obtenerProductoPorId,
  obtenerCategorias,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from './productosService'
import { iniciarSesion } from './authService'
import { instalarApiFalsa, bd, llamadas } from '../test-api'

const NUEVO = { id: 'TEST1', nombre: 'Peras', categoria: 'Frutas Frescas', precio: 900, unidad: 'kilo', stock: 10 }

describe('productosService', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('obtiene los 8 productos del backend', async () => {
    expect((await obtenerProductos()).length).toBe(8)
    expect(llamadas[0]).toEqual(jasmine.objectContaining({ metodo: 'GET', ruta: '/v1/productos' }))
  })

  it('puede filtrar por categoría en el backend', async () => {
    const frutas = await obtenerProductos('Frutas Frescas')
    expect(frutas.length).toBe(3)
  })

  it('busca un producto por su código', async () => {
    expect((await obtenerProductoPorId('FR001')).nombre).toBe('Manzanas Fuji')
  })

  it('devuelve null si el código no existe', async () => {
    expect(await obtenerProductoPorId('NOEXISTE')).toBeNull()
  })

  it('otros errores se propagan', async () => {
    bd.falloServidor = true
    await expectAsync(obtenerProductoPorId('FR001')).toBeRejectedWithError('Error interno del servidor')
  })

  it('obtiene las categorías', async () => {
    expect((await obtenerCategorias()).map((c) => c.nombre)).toContain('Frutas Frescas')
  })

  it('sin sesión no se puede crear un producto (401)', async () => {
    await expectAsync(crearProducto(NUEVO)).toBeRejectedWith(jasmine.objectContaining({ estado: 401 }))
  })

  it('el vendedor no puede crear productos (403)', async () => {
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    await expectAsync(crearProducto(NUEVO)).toBeRejectedWith(jasmine.objectContaining({ estado: 403 }))
  })

  it('el administrador crea, actualiza y elimina un producto', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    await crearProducto(NUEVO)
    expect(bd.productos.some((p) => p.id === 'TEST1')).toBe(true)

    await actualizarProducto('TEST1', { ...NUEVO, precio: 1500 })
    expect(bd.productos.find((p) => p.id === 'TEST1').precio).toBe(1500)

    await eliminarProducto('TEST1')
    expect(bd.productos.some((p) => p.id === 'TEST1')).toBe(false)
  })

  it('crear un código repetido da 409', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    await expectAsync(crearProducto({ ...NUEVO, id: 'FR001' })).toBeRejectedWith(
      jasmine.objectContaining({ estado: 409 })
    )
  })
})
