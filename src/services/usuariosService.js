import { api, ApiError } from './api.js'

// Registro público desde la tienda (el backend siempre lo crea como Cliente)
export function registrarCliente(datos) {
  return api.post('/v1/auth/registro', datos, { auth: false })
}

// Las siguientes funciones son solo para el Administrador
export function obtenerUsuarios() {
  return api.get('/v1/usuarios')
}

export async function obtenerUsuarioPorRun(run) {
  try {
    return await api.get(`/v1/usuarios/${encodeURIComponent(run)}`)
  } catch (e) {
    if (e instanceof ApiError && e.estado === 404) return null
    throw e
  }
}

export function crearUsuario(usuario) {
  return api.post('/v1/usuarios', usuario)
}

export function actualizarUsuario(run, usuario) {
  return api.put(`/v1/usuarios/${encodeURIComponent(run)}`, usuario)
}

export function eliminarUsuario(run) {
  return api.delete(`/v1/usuarios/${encodeURIComponent(run)}`)
}
