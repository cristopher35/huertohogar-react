import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import AdminProductoVer from './AdminProductoVer'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd } from '../../test-api'

async function dibujar(codigo, correo = 'admin@duoc.cl', password = 'admin123') {
  await iniciarSesion(correo, password)
  return renderConProviders(
    <Routes>
      <Route path="/admin/productos/:id" element={<AdminProductoVer />} />
    </Routes>,
    { ruta: `/admin/productos/${codigo}` }
  )
}

describe('AdminProductoVer', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('muestra la ficha completa del producto traída del backend', async () => {
    await dibujar('FR001')
    expect(await screen.findByRole('heading', { level: 1, name: 'Manzanas Fuji' })).toBeTruthy()
    expect(screen.getByText('FR001')).toBeTruthy()
    expect(screen.getByText('Frutas Frescas')).toBeTruthy()
    expect(screen.getByText('$1.200 por kilo')).toBeTruthy()
    expect(screen.getByText('150')).toBeTruthy()
    expect(screen.getByText('No definido')).toBeTruthy()
  })

  it('un producto sin precio ni stock muestra "No especificado"', async () => {
    await dibujar('PL001')
    await screen.findByRole('heading', { level: 1, name: 'Leche Entera' })
    expect(screen.getAllByText('No especificado').length).toBe(2)
  })

  it('un producto con precio pero sin unidad muestra solo el precio', async () => {
    bd.productos.find((p) => p.id === 'FR001').unidad = null
    await dibujar('FR001')
    expect(await screen.findByText('$1.200')).toBeTruthy()
  })

  it('un producto con stock crítico lo muestra', async () => {
    bd.productos.find((p) => p.id === 'FR001').stockCritico = 10
    await dibujar('FR001')
    expect(await screen.findByText('10')).toBeTruthy()
    expect(screen.queryByText('No definido')).toBeNull()
  })

  it('con un código que no existe muestra el aviso y un enlace para volver', async () => {
    await dibujar('XXXX')
    expect(await screen.findByText('Producto no encontrado')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Volver a productos' }).getAttribute('href')).toBe('/admin/productos')
  })

  it('si el backend falla muestra el error', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    bd.falloServidor = true
    renderConProviders(
      <Routes>
        <Route path="/admin/productos/:id" element={<AdminProductoVer />} />
      </Routes>,
      { ruta: '/admin/productos/FR001' }
    )
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })

  it('el administrador ve el botón Editar', async () => {
    await dibujar('FR001')
    expect((await screen.findByRole('link', { name: 'Editar' })).getAttribute('href')).toBe('/admin/productos/FR001/editar')
  })

  it('el vendedor no ve el botón Editar', async () => {
    await dibujar('FR001', 'vendedor@duoc.cl', 'vend1234')
    await screen.findByRole('heading', { level: 1, name: 'Manzanas Fuji' })
    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull()
  })
})
