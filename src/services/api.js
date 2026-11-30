import { API_URL } from '../config/api.config'

// Cliente HTTP único de la aplicación. Todas las llamadas al backend pasan por aquí:
// 1) agrega el token JWT en la cabecera Authorization
// 2) si el access token venció, lo renueva con el refresh token (una sola vez)
// 3) convierte las respuestas de error del backend en un ApiError con mensaje legible

const CLAVE_TOKENS = 'huertohogar_tokens'
export const EVENTO_SESION_EXPIRADA = 'huertohogar:sesion-expirada'

export class ApiError extends Error {
  constructor(estado, mensaje, errores = null) {
    super(mensaje)
    this.name = 'ApiError'
    this.estado = estado
    this.errores = errores
  }
}

// ---- Tokens ---------------------------------------------------------------

export function obtenerTokens() {
  try {
    const datos = localStorage.getItem(CLAVE_TOKENS)
    return datos ? JSON.parse(datos) : null
  } catch {
    return null
  }
}

export function guardarTokens(accessToken, refreshToken) {
  localStorage.setItem(CLAVE_TOKENS, JSON.stringify({ accessToken, refreshToken }))
}

export function borrarTokens() {
  localStorage.removeItem(CLAVE_TOKENS)
}

// Lee la fecha de expiración (exp) del JWT sin verificar la firma: la firma
// solo la puede verificar el backend; aquí solo sirve para no enviar un token vencido.
export function tokenExpirado(token, margenSegundos = 10) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    return !payload.exp || payload.exp * 1000 <= Date.now() + margenSegundos * 1000
  } catch {
    return true
  }
}

// Si varias peticiones necesitan renovar al mismo tiempo, comparten la misma promesa
let renovacionEnCurso = null

export async function renovarToken() {
  const tokens = obtenerTokens()
  if (!tokens || !tokens.refreshToken || tokenExpirado(tokens.refreshToken, 0)) {
    throw new ApiError(401, 'Tu sesión expiró. Vuelve a iniciar sesión.')
  }
  if (!renovacionEnCurso) {
    renovacionEnCurso = fetch(`${API_URL}/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    })
      .then(async (resp) => {
        if (!resp.ok) throw new ApiError(401, 'Tu sesión expiró. Vuelve a iniciar sesión.')
        const datos = await resp.json()
        guardarTokens(datos.accessToken, datos.refreshToken)
        return datos
      })
      .finally(() => {
        renovacionEnCurso = null
      })
  }
  return renovacionEnCurso
}

function avisarSesionExpirada() {
  borrarTokens()
  window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA))
}

// ---- Peticiones -------------------------------------------------------------

async function leerError(resp) {
  let datos = null
  try {
    datos = await resp.json()
  } catch {
    // respuesta sin cuerpo JSON
  }
  const mensaje = (datos && datos.mensaje) || `Error ${resp.status} al comunicarse con el servidor.`
  return new ApiError(resp.status, mensaje, datos ? datos.errores : null)
}

async function enviar(metodo, ruta, cuerpo, conToken) {
  const cabeceras = {}
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json'
  if (conToken) {
    const tokens = obtenerTokens()
    if (tokens && tokens.accessToken) cabeceras.Authorization = `Bearer ${tokens.accessToken}`
  }
  try {
    return await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. ¿Está encendido el backend?')
  }
}

/**
 * Hace una petición al backend.
 * @param {string} metodo GET, POST, PUT o DELETE
 * @param {string} ruta ej: '/v1/productos'
 * @param {object} [cuerpo] datos que se envían como JSON
 * @param {{ auth?: boolean }} [opciones] auth: enviar el token (por defecto si hay sesión)
 */
export async function peticion(metodo, ruta, cuerpo, { auth = true } = {}) {
  const tokens = obtenerTokens()
  const conToken = auth && !!tokens

  // Renovación preventiva: si el access token ya venció, se pide uno nuevo antes
  if (conToken && tokenExpirado(tokens.accessToken)) {
    try {
      await renovarToken()
    } catch (e) {
      avisarSesionExpirada()
      throw e
    }
  }

  let resp = await enviar(metodo, ruta, cuerpo, conToken)

  // Si el backend responde 401 con un token enviado, se intenta renovar una vez y reintentar
  if (resp.status === 401 && conToken) {
    try {
      await renovarToken()
    } catch (e) {
      avisarSesionExpirada()
      throw e
    }
    resp = await enviar(metodo, ruta, cuerpo, true)
    if (resp.status === 401) {
      avisarSesionExpirada()
    }
  }

  if (!resp.ok) throw await leerError(resp)
  if (resp.status === 204) return null
  const texto = await resp.text()
  return texto ? JSON.parse(texto) : null
}

export const api = {
  get: (ruta, opciones) => peticion('GET', ruta, undefined, opciones),
  post: (ruta, cuerpo, opciones) => peticion('POST', ruta, cuerpo, opciones),
  put: (ruta, cuerpo, opciones) => peticion('PUT', ruta, cuerpo, opciones),
  delete: (ruta, opciones) => peticion('DELETE', ruta, undefined, opciones),
}
