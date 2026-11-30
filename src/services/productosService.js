import { api, ApiError } from './api.js'

// Catálogo (público)
export function obtenerProductos(categoria) {
  const filtro = categoria ? `?categoria=${encodeURIComponent(categoria)}` : ''
  return api.get(`/v1/productos${filtro}`, { auth: false })
}

// Devuelve null si el producto no existe (404)
export async function obtenerProductoPorId(id) {
  try {
    return await api.get(`/v1/productos/${encodeURIComponent(id)}`, { auth: false })
  } catch (e) {
    if (e instanceof ApiError && e.estado === 404) return null
    throw e
  }
}

export function obtenerCategorias() {
  return api.get('/v1/categorias', { auth: false })
}

// Solo Administrador (el backend valida el rol con el JWT)
export function crearProducto(producto) {
  return api.post('/v1/productos', producto)
}

export function actualizarProducto(id, producto) {
  return api.put(`/v1/productos/${encodeURIComponent(id)}`, producto)
}

export function eliminarProducto(id) {
  return api.delete(`/v1/productos/${encodeURIComponent(id)}`)
}
