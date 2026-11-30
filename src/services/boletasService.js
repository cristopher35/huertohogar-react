import { api, ApiError } from './api.js'

// Confirma el carrito. El backend valida stock y calcula el total.
export function crearBoleta(items) {
  return api.post('/v1/boletas', {
    items: items.map((i) => ({ idProducto: i.id, cantidad: i.cantidad })),
  })
}

// Compras del usuario conectado
export function obtenerMisBoletas() {
  return api.get('/v1/boletas/mis-boletas')
}

// Administrador y Vendedor
export function obtenerBoletas() {
  return api.get('/v1/boletas')
}

export async function obtenerBoleta(id) {
  try {
    return await api.get(`/v1/boletas/${encodeURIComponent(id)}`)
  } catch (e) {
    if (e instanceof ApiError && e.estado === 404) return null
    throw e
  }
}

// Solo Administrador
export function cambiarEstadoBoleta(id, estado) {
  return api.put(`/v1/boletas/${encodeURIComponent(id)}/estado`, { estado })
}

export const ESTADOS_BOLETA = ['PAGADA', 'DESPACHADA', 'ENTREGADA', 'ANULADA']
