import { screen, fireEvent } from '@testing-library/react'
import AdminProductos from './AdminProductos'
import { renderConProviders, esperarQue } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd, crearBoletaEjemplo } from '../../test-api'

// Filas de datos de la tabla (se descuenta la fila del encabezado)
const contarFilas = () => screen.getAllByRole('row').length - 1

async function dibujarComo(correo, password) {
  await iniciarSesion(correo, password)
  renderConProviders(<AdminProductos />)
  await screen.findByText('Manzanas Fuji')
}
const comoAdmin = () => dibujarComo('admin@duoc.cl', 'admin123')
const comoVendedor = () => dibujarComo('vendedor@duoc.cl', 'vend1234')

describe('AdminProductos', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('lista los 8 productos del backend con su precio formateado', async () => {
    await comoAdmin()
    expect(contarFilas()).toBe(8)
    expect(screen.getByText('$1.200')).toBeTruthy()
  })

  it('un producto sin precio ni stock muestra "No especificado"', async () => {
    await comoAdmin()
    expect(screen.getAllByText('No especificado').length).toBe(2)
  })

  it('marca los productos con stock crítico', async () => {
    bd.productos.find((p) => p.id === 'FR001').stockCritico = 200
    await comoAdmin()
    expect(screen.getByText('Crítico')).toBeTruthy()
  })

  it('el administrador ve Ver, Editar y Eliminar en cada fila, y "Nuevo producto"', async () => {
    await comoAdmin()
    expect(screen.getAllByRole('link', { name: 'Ver' }).length).toBe(8)
    expect(screen.getAllByRole('link', { name: 'Editar' }).length).toBe(8)
    expect(screen.getAllByRole('button', { name: 'Eliminar' }).length).toBe(8)
    expect(screen.getByRole('link', { name: 'Nuevo producto' }).getAttribute('href')).toBe('/admin/productos/nuevo')
  })

  it('el vendedor solo ve el botón Ver', async () => {
    await comoVendedor()
    expect(screen.getAllByRole('link', { name: 'Ver' }).length).toBe(8)
    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Nuevo producto' })).toBeNull()
  })

  it('los enlaces de cada fila apuntan al producto correcto', async () => {
    await comoAdmin()
    expect(screen.getAllByRole('link', { name: 'Ver' })[0].getAttribute('href')).toBe('/admin/productos/FR001')
    expect(screen.getAllByRole('link', { name: 'Editar' })[0].getAttribute('href')).toBe('/admin/productos/FR001/editar')
  })

  // MOCK: se reemplaza window.confirm para simular que el usuario acepta
  it('al confirmar, elimina el producto en el backend y recarga la lista', async () => {
    const confirmar = spyOn(window, 'confirm').and.returnValue(true)
    await comoAdmin()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(confirmar).toHaveBeenCalledWith('¿Eliminar "Manzanas Fuji"?')
    await esperarQue(() => contarFilas() === 7)
    expect(contarFilas()).toBe(7)
    expect(screen.queryByText('Manzanas Fuji')).toBeNull()
    expect(bd.productos.some((p) => p.id === 'FR001')).toBe(false)
  })

  it('si el backend no permite eliminar, muestra el motivo', async () => {
    crearBoletaEjemplo() // FR001 ya tiene ventas
    spyOn(window, 'confirm').and.returnValue(true)
    await comoAdmin()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(await screen.findByText(/el producto tiene ventas registradas/)).toBeTruthy()
    expect(contarFilas()).toBe(8)
  })

  // MOCK: se simula que el usuario cancela
  it('si se cancela la confirmación, no elimina nada', async () => {
    spyOn(window, 'confirm').and.returnValue(false)
    await comoAdmin()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(contarFilas()).toBe(8)
    expect(bd.productos.some((p) => p.id === 'FR001')).toBe(true)
  })

  it('si el backend falla muestra el error', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    bd.falloServidor = true
    renderConProviders(<AdminProductos />)
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })
})
