import { screen, fireEvent } from '@testing-library/react'
import Carrito from './Carrito'
import { renderConProviders, MANZANAS, LECHE } from '../test-utils'
import { agregarAlCarrito } from '../services/carritoService'
import { iniciarSesion } from '../services/authService'
import { instalarApiFalsa, bd, llamadas } from '../test-api'

const ZANAHORIAS = { id: 'VR001', nombre: 'Zanahorias Orgánicas', precio: 900, imagen: '/img/zanahorias-organicas.jpg' }

describe('Carrito', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  // Deja en el carrito: 2 Manzanas ($1.200 c/u) y 1 Zanahoria ($900)
  function cargarCarrito() {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito(ZANAHORIAS, 1)
  }

  it('con el carrito vacío muestra el aviso y un enlace al catálogo', () => {
    renderConProviders(<Carrito />)
    expect(screen.getByText('Tu carrito está vacío.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ir al catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('muestra cada producto con su subtotal y el total', () => {
    cargarCarrito()
    renderConProviders(<Carrito />)
    expect(screen.getByText('Manzanas Fuji')).toBeTruthy()
    expect(screen.getByText('Zanahorias Orgánicas')).toBeTruthy()
    expect(screen.getByText('$2.400')).toBeTruthy()
    expect(screen.getByText('Total: $3.300')).toBeTruthy()
  })

  it('un producto sin precio se muestra con $0', () => {
    agregarAlCarrito(LECHE, 2)
    renderConProviders(<Carrito />)
    expect(screen.getAllByText('$0').length).toBe(2)
    expect(screen.getByText('Total: $0')).toBeTruthy()
  })

  it('al cambiar una cantidad se actualizan el subtotal y el total', () => {
    cargarCarrito()
    renderConProviders(<Carrito />)
    fireEvent.change(screen.getAllByRole('spinbutton')[0], { target: { value: '3' } })
    expect(screen.getByText('$3.600')).toBeTruthy()
    expect(screen.getByText('Total: $4.500')).toBeTruthy()
  })

  it('una cantidad en 0 quita el producto del carrito', () => {
    cargarCarrito()
    renderConProviders(<Carrito />)
    fireEvent.change(screen.getAllByRole('spinbutton')[0], { target: { value: '0' } })
    expect(screen.queryByText('Manzanas Fuji')).toBeNull()
    expect(screen.getByText('Total: $900')).toBeTruthy()
  })

  it('el botón "Quitar" elimina solo ese producto', () => {
    cargarCarrito()
    renderConProviders(<Carrito />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Quitar' })[1])
    expect(screen.getByText('Manzanas Fuji')).toBeTruthy()
    expect(screen.queryByText('Zanahorias Orgánicas')).toBeNull()
  })

  it('"Vaciar carrito" deja el carrito vacío y borra el almacenamiento', () => {
    cargarCarrito()
    renderConProviders(<Carrito />)
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }))
    expect(screen.getByText('Tu carrito está vacío.')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('huertohogar_carrito'))).toEqual([])
  })

  describe('confirmar compra (POST /api/v1/boletas)', () => {
    it('sin sesión pide iniciar sesión en vez de comprar', () => {
      cargarCarrito()
      renderConProviders(<Carrito />)
      expect(screen.queryByRole('button', { name: 'Confirmar compra' })).toBeNull()
      expect(screen.getByRole('link', { name: 'Inicia sesión para comprar' }).getAttribute('href')).toBe('/login')
    })

    it('con sesión genera la boleta, vacía el carrito y muestra el número', async () => {
      await iniciarSesion('cliente@gmail.com', 'cliente1')
      cargarCarrito()
      renderConProviders(<Carrito />)

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }))

      expect(await screen.findByText('¡Compra realizada!')).toBeTruthy()
      expect(screen.getByText('Tu boleta N° 1 por $3.300 fue registrada.')).toBeTruthy()
      expect(JSON.parse(localStorage.getItem('huertohogar_carrito'))).toEqual([])
      expect(bd.productos.find((p) => p.id === 'FR001').stock).toBe(148)
      expect(llamadas.at(-1).cabeceras.Authorization).toContain('Bearer ')
      expect(screen.getByRole('link', { name: 'Ver mis compras' }).getAttribute('href')).toBe('/mis-compras')
    })

    it('si no hay stock suficiente muestra el error del backend y no vacía el carrito', async () => {
      await iniciarSesion('cliente@gmail.com', 'cliente1')
      agregarAlCarrito(MANZANAS, 500)
      renderConProviders(<Carrito />)

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }))

      expect(await screen.findByText("Stock insuficiente para 'Manzanas Fuji'. Disponible: 150.")).toBeTruthy()
      expect(screen.getByText('Manzanas Fuji')).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Confirmar compra' }).disabled).toBe(false)
    })
  })
})
