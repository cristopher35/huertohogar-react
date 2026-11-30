import {
  obtenerCarrito,
  agregarAlCarrito,
  actualizarCantidad,
  quitarDelCarrito,
  vaciarCarrito,
  totalUnidades,
  totalPrecio,
} from './carritoService'
import { MANZANAS, NARANJAS, LECHE } from '../test-utils'

describe('carritoService', () => {
  // Cada prueba parte con el almacenamiento limpio, para que no dependan entre sí
  beforeEach(() => {
    localStorage.clear()
  })

  it('el carrito parte vacío', () => {
    expect(obtenerCarrito()).toEqual([])
  })

  it('si lo guardado está corrupto, el carrito queda vacío', () => {
    localStorage.setItem('huertohogar_carrito', '{malo')
    expect(obtenerCarrito()).toEqual([])
  })

  it('agrega un producto nuevo guardando nombre, precio e imagen', () => {
    agregarAlCarrito(MANZANAS, 2)
    expect(obtenerCarrito()).toEqual([{ ...MANZANAS, cantidad: 2 }])
  })

  it('suma la cantidad si el producto ya estaba en el carrito', () => {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito(MANZANAS, 1)
    expect(obtenerCarrito().length).toBe(1)
    expect(obtenerCarrito()[0].cantidad).toBe(3)
  })

  it('actualiza la cantidad de un producto', () => {
    agregarAlCarrito(MANZANAS, 2)
    actualizarCantidad('FR001', 5)
    expect(obtenerCarrito()[0].cantidad).toBe(5)
  })

  it('quita el producto si la cantidad nueva es 0 o menor', () => {
    agregarAlCarrito(MANZANAS, 2)
    actualizarCantidad('FR001', 0)
    expect(obtenerCarrito()).toEqual([])
    agregarAlCarrito(MANZANAS, 2)
    actualizarCantidad('FR001', -3)
    expect(obtenerCarrito()).toEqual([])
  })

  it('actualizar un producto no altera a los demás', () => {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito(NARANJAS, 1)
    actualizarCantidad('FR001', 4)
    expect(obtenerCarrito()[1].cantidad).toBe(1)
  })

  it('quita un producto del carrito', () => {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito(NARANJAS, 1)
    quitarDelCarrito('FR001')
    expect(obtenerCarrito().map((i) => i.id)).toEqual(['FR002'])
  })

  it('vacía el carrito', () => {
    agregarAlCarrito(MANZANAS, 2)
    vaciarCarrito()
    expect(obtenerCarrito()).toEqual([])
  })

  it('cuenta las unidades totales', () => {
    agregarAlCarrito(MANZANAS, 2)
    agregarAlCarrito(NARANJAS, 3)
    expect(totalUnidades()).toBe(5)
  })

  it('calcula el total con el precio guardado de cada producto', () => {
    agregarAlCarrito(MANZANAS, 2) // 2400
    agregarAlCarrito(NARANJAS, 3) // 3000
    expect(totalPrecio()).toBe(5400)
  })

  it('un producto sin precio suma 0 al total', () => {
    agregarAlCarrito(LECHE, 2)
    expect(totalPrecio()).toBe(0)
  })

  it('el carrito vacío tiene total 0', () => {
    expect(totalPrecio()).toBe(0)
    expect(totalUnidades()).toBe(0)
  })
})
