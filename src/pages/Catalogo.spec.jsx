import { screen, fireEvent } from '@testing-library/react'
import Catalogo from './Catalogo'
import { renderConProviders } from '../test-utils'
import { instalarApiFalsa, bd } from '../test-api'

// Cada producto se muestra como un título de nivel 2 dentro de su tarjeta
const contarProductos = () => screen.queryAllByRole('heading', { level: 2 }).length

function buscar(texto) {
  fireEvent.change(screen.getByPlaceholderText('Buscar producto...'), { target: { value: texto } })
}

function elegirCategoria(categoria) {
  fireEvent.change(screen.getByRole('combobox'), { target: { value: categoria } })
}

// Dibuja y espera a que lleguen los productos del backend
async function dibujar() {
  renderConProviders(<Catalogo />)
  await screen.findByText('Manzanas Fuji')
}

describe('Catalogo', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('muestra los 8 productos que entrega el backend', async () => {
    await dibujar()
    expect(contarProductos()).toBe(8)
  })

  it('las categorías del filtro vienen del backend', async () => {
    await dibujar()
    expect(screen.getByRole('option', { name: 'Productos Lácteos' })).toBeTruthy()
  })

  it('filtra por nombre mientras se escribe en el buscador', async () => {
    await dibujar()
    buscar('manz')
    expect(contarProductos()).toBe(1)
    expect(screen.queryByText('Naranjas Valencia')).toBeNull()
  })

  it('el buscador no distingue mayúsculas de minúsculas', async () => {
    await dibujar()
    buscar('MIEL')
    expect(screen.getByText('Miel Orgánica')).toBeTruthy()
  })

  it('filtra por categoría', async () => {
    await dibujar()
    elegirCategoria('Frutas Frescas')
    expect(contarProductos()).toBe(3)
    expect(screen.queryByText('Miel Orgánica')).toBeNull()
  })

  it('combina el filtro de categoría con el de nombre', async () => {
    await dibujar()
    elegirCategoria('Verduras Orgánicas')
    buscar('espinaca')
    expect(contarProductos()).toBe(1)
    expect(screen.getByText('Espinacas Frescas')).toBeTruthy()
  })

  it('avisa cuando no hay resultados', async () => {
    await dibujar()
    buscar('zzzz')
    expect(contarProductos()).toBe(0)
    expect(screen.getByText('No se encontraron productos.')).toBeTruthy()
  })

  it('si no hay conexión con el backend muestra el error', async () => {
    bd.sinConexion = true
    renderConProviders(<Catalogo />)
    expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeTruthy()
    expect(screen.queryByText('No se encontraron productos.')).toBeNull()
  })

  it('al agregar un producto muestra el mensaje y lo guarda en el carrito', async () => {
    await dibujar()
    buscar('manz')

    fireEvent.change(screen.getByLabelText('Cantidad de Manzanas Fuji'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))

    expect(screen.getByText('2 x Manzanas Fuji agregado al carrito')).toBeTruthy()
    const carrito = JSON.parse(localStorage.getItem('huertohogar_carrito'))
    expect(carrito[0]).toEqual(jasmine.objectContaining({ id: 'FR001', cantidad: 2 }))
  })

  it('el producto sin precio (Leche Entera) no se puede agregar', async () => {
    await dibujar()
    elegirCategoria('Productos Lácteos')
    expect(screen.getByRole('button', { name: 'Agregar' }).disabled).toBe(true)
  })
})
