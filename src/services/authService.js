import { api, guardarTokens, borrarTokens, obtenerTokens, ApiError } from './api.js'

// Datos mínimos del usuario conectado que la interfaz necesita (sin contraseña).
// El token JWT se guarda aparte (ver api.js); esto solo sirve para pintar la UI
// al recargar la página mientras el backend confirma que la sesión sigue válida.
const CLAVE = 'huertohogar_sesion'

function aSesion(usuario) {
  return { correo: usuario.correo, nombre: usuario.nombre, tipo: usuario.tipo }
}

function guardarSesion(usuario) {
  const sesion = aSesion(usuario)
  localStorage.setItem(CLAVE, JSON.stringify(sesion))
  return sesion
}

// Devuelve la sesión si el login fue correcto, o null si las credenciales no coinciden.
// Otros errores (servidor apagado, etc.) se lanzan para que la pantalla los muestre.
export async function iniciarSesion(correo, password) {
  try {
    const respuesta = await api.post('/v1/auth/login', { correo, password }, { auth: false })
    guardarTokens(respuesta.accessToken, respuesta.refreshToken)
    return guardarSesion(respuesta.usuario)
  } catch (e) {
    if (e instanceof ApiError && (e.estado === 401 || e.estado === 400)) return null
    throw e
  }
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE)
  borrarTokens()
}

// Sesión guardada en el navegador (solo si también existen los tokens)
export function sesionActual() {
  try {
    const datos = localStorage.getItem(CLAVE)
    if (!datos || !obtenerTokens()) return null
    return JSON.parse(datos)
  } catch {
    return null
  }
}

// Confirma con el backend que el token sigue siendo válido (y trae el rol actualizado).
// Si el token no sirve y tampoco se puede renovar, cierra la sesión.
export async function verificarSesion() {
  if (!sesionActual()) return null
  try {
    const usuario = await api.get('/v1/auth/me')
    return guardarSesion(usuario)
  } catch (e) {
    if (e instanceof ApiError && (e.estado === 401 || e.estado === 403 || e.estado === 404)) {
      cerrarSesion()
      return null
    }
    // Error de red: se mantiene la sesión local hasta que el servidor responda
    return sesionActual()
  }
}

export function tieneRol(rolesPermitidos) {
  const sesion = sesionActual()
  return !!sesion && rolesPermitidos.includes(sesion.tipo)
}
