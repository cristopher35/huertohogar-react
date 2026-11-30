import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import DetalleProducto from './DetalleProducto'
import { renderConProviders } from '../test-utils'
import { instalarApiFalsa, bd } from '../test-api'

// La ruta con ":id" es la que permite que useParams lea el código del producto
function dibujar(codigo) {
  return renderConProviders(
    <Routes>
      <Route path="/producto/:id" element={<DetalleProducto />} />
    </Routes>,
    { ruta: `/producto/${codigo}` }
  )
}

describe('DetalleProducto', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('pide al backend el producto de la dirección y muestra sus datos', async () => {
    dibujar('FR001')
    expect(await screen.findByRole('heading', { level: 1, name: 'Manzanas Fuji' })).toBeTruthy()
    expect(screen.getByText(/Manzanas Fuji crujientes/)).toBeTruthy()
    expect(screen.getByText(/\$1\.200/)).toBeTruthy()
    expect(screen.getByText('Stock disponible: 150')).toBeTruthy()
  })

  it('con un código que no existe (404) muestra "Producto no encontrado"', async () => {
    dibujar('XXXX')
    expect(await screen.findByText('Producto no encontrado')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Volver al catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('si el backend falla muestra el error', async () => {
    bd.falloServidor = true
    dibujar('FR001')
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })

  it('un producto sin precio (Leche Entera) no se puede agregar', async () => {
    dibujar('PL001')
    expect(await screen.findByText('Precio y stock no disponibles.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' }).disabled).toBe(true)
  })

  it('un producto sin stock no se puede agregar', async () => {
    bd.productos.find((p) => p.id === 'FR001').stock = 0
    dibujar('FR001')
    expect(await screen.findByText('Stock disponible: 0')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' }).disabled).toBe(true)
  })

  it('agrega la cantidad elegida al carrito y muestra el mensaje', async () => {
    dibujar('FR001')
    await screen.findByText('Stock disponible: 150')
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))

    expect(screen.getByText('2 x Manzanas Fuji agregado al carrito')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('huertohogar_carrito'))[0]).toEqual(
      jasmine.objectContaining({ id: 'FR001', cantidad: 2, nombre: 'Manzanas Fuji' })
    )
  })

  it('después de agregar, la cantidad vuelve a 1', async () => {
    dibujar('FR001')
    const campo = await screen.findByLabelText('Cantidad')
    fireEvent.change(campo, { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(campo.value).toBe('1')
  })

  it('el enlace de migas de pan vuelve al catálogo', async () => {
    dibujar('FR001')
    expect((await screen.findByRole('link', { name: 'Catálogo' })).getAttribute('href')).toBe('/catalogo')
  })
})
