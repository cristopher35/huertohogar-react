import { screen, fireEvent } from '@testing-library/react'
import Inicio from './Inicio'
import { renderConProviders } from '../test-utils'
import { instalarApiFalsa, bd } from '../test-api'
import { BLOGS } from '../data/blogs'

describe('Inicio', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('muestra la bienvenida y un enlace al catálogo', () => {
    renderConProviders(<Inicio />)
    expect(screen.getByRole('heading', { level: 1, name: 'HuertoHogar' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('muestra "Cargando" mientras espera al backend', () => {
    renderConProviders(<Inicio />)
    expect(screen.getByText('Cargando productos...')).toBeTruthy()
  })

  it('muestra 4 productos destacados traídos del backend, todos con precio', async () => {
    renderConProviders(<Inicio />)
    expect(await screen.findByText('Manzanas Fuji')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Agregar' }).length).toBe(4)
    expect(screen.queryByText('Leche Entera')).toBeNull()
  })

  it('si el backend falla muestra el error', async () => {
    bd.falloServidor = true
    renderConProviders(<Inicio />)
    expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
  })

  it('muestra los artículos del blog', () => {
    renderConProviders(<Inicio />)
    BLOGS.forEach((articulo) => {
      expect(screen.getByText(articulo.titulo)).toBeTruthy()
    })
  })

  it('se puede agregar un destacado al carrito desde el inicio', async () => {
    renderConProviders(<Inicio />)
    await screen.findByText('Manzanas Fuji')
    fireEvent.click(screen.getAllByRole('button', { name: 'Agregar' })[0])

    const carrito = JSON.parse(localStorage.getItem('huertohogar_carrito'))
    expect(carrito.length).toBe(1)
    expect(carrito[0]).toEqual(jasmine.objectContaining({ id: 'FR001', cantidad: 1, precio: 1200 }))
  })
})
