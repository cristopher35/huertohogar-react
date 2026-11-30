// Backend FALSO para las pruebas (Karma + Jasmine).
// Reemplaza window.fetch con un spy que responde como el backend Spring Boot real
// (mismas rutas, códigos HTTP y formato JSON), usando datos en memoria.
// Así las pruebas no necesitan el servidor ni la base de datos encendidos.
import { API_URL } from './config/api.config'
import { PRODUCTOS_SEED, CATEGORIAS } from './data/productos'
import { USUARIOS_SEED } from './data/usuarios'

const ROL = { Administrador: 'ADMINISTRADOR', Vendedor: 'VENDEDOR', Cliente: 'CLIENTE' }

// "Base de datos" en memoria, accesible desde las pruebas para preparar o revisar datos
export const bd = {
  productos: [],
  usuarios: [],
  categorias: [],
  boletas: [],
  siguienteBoleta: 1,
  // Simulaciones de fallas
  sinConexion: false,
  falloServidor: false,
}

export function reiniciarBd() {
  bd.productos = PRODUCTOS_SEED.map((p) => ({ ...p }))
  bd.usuarios = USUARIOS_SEED.map((u) => ({ ...u }))
  bd.categorias = CATEGORIAS.map((nombre, i) => ({ id: i + 1, nombre }))
  bd.boletas = []
  bd.siguienteBoleta = 1
  bd.sinConexion = false
  bd.falloServidor = false
}

// ---- JWT falso: mismo formato (header.payload.firma) para que el frontend pueda leer "exp"
export function tokenFalso(correo, { tipo = 'access', segundos = 1800 } = {}) {
  const payload = { sub: correo, tipo, exp: Math.floor(Date.now() / 1000) + segundos }
  return `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(payload))}.firma-falsa`
}

function leerToken(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    if (token.split('.')[2] !== 'firma-falsa') return null
    if (payload.exp * 1000 <= Date.now()) return null
    return payload
  } catch {
    return null
  }
}

// ---- Utilidades de respuesta
function respuesta(status, cuerpo) {
  const texto = cuerpo === undefined ? '' : JSON.stringify(cuerpo)
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(texto),
    text: async () => texto,
  }
}
const error = (status, mensaje) => respuesta(status, { estado: status, mensaje, errores: null })

const sinPassword = ({ password, ...resto }) => resto // eslint-disable-line no-unused-vars

function productoRespuesta(p) {
  const enStockCritico = p.stock !== null && p.stockCritico !== null && p.stockCritico !== undefined
    && p.stock <= p.stockCritico
  return { stockCritico: null, ...p, enStockCritico }
}

function emitirTokens(u) {
  return {
    accessToken: tokenFalso(u.correo),
    refreshToken: tokenFalso(u.correo, { tipo: 'refresh', segundos: 604800 }),
    tipoToken: 'Bearer',
    expiraEnSegundos: 1800,
    usuario: sinPassword(u),
  }
}

// Registro de llamadas recibidas (para comprobar qué envió el frontend)
export const llamadas = []

async function manejar(url, opciones = {}) {
  if (bd.sinConexion) throw new TypeError('Failed to fetch')

  const metodo = (opciones.method || 'GET').toUpperCase()
  const completa = String(url).replace(API_URL, '')
  const [ruta, query = ''] = completa.split('?')
  const params = new URLSearchParams(query)
  const cuerpo = opciones.body ? JSON.parse(opciones.body) : undefined
  const cabeceras = opciones.headers || {}
  llamadas.push({ metodo, ruta, cuerpo, cabeceras })

  if (bd.falloServidor) return error(500, 'Error interno del servidor')

  // Usuario autenticado según el token enviado
  let usuario = null
  let tokenInvalido = false
  if (cabeceras.Authorization) {
    const datos = leerToken(cabeceras.Authorization.replace('Bearer ', ''))
    usuario = datos && datos.tipo === 'access'
      ? bd.usuarios.find((u) => u.correo.toLowerCase() === datos.sub.toLowerCase())
      : null
    tokenInvalido = !usuario
  }
  const rol = usuario ? ROL[usuario.tipo] : null
  const requiere = (...roles) => {
    if (!usuario) return error(401, 'Debes iniciar sesión o tu sesión expiró.')
    if (roles.length && !roles.includes(rol)) return error(403, 'No tienes permisos para realizar esta acción.')
    return null
  }
  if (tokenInvalido && !ruta.startsWith('/v1/auth/')) {
    // Igual que Spring: un token inválido en una ruta pública se ignora; en una privada da 401
    const publica = metodo === 'GET' && (ruta.startsWith('/v1/productos') || ruta.startsWith('/v1/categorias'))
    if (!publica) return error(401, 'Debes iniciar sesión o tu sesión expiró.')
  }

  const partes = ruta.split('/').filter(Boolean).map(decodeURIComponent) // ['v1','productos','FR001']
  const recurso = partes[1]
  const id = partes[2]

  // ---------------- AUTH
  if (recurso === 'auth') {
    if (id === 'login' && metodo === 'POST') {
      const u = bd.usuarios.find((x) => x.correo.toLowerCase() === String(cuerpo.correo).toLowerCase())
      if (!u || u.password !== cuerpo.password) return error(401, 'Correo o contraseña incorrectos.')
      return respuesta(200, emitirTokens(u))
    }
    if (id === 'refresh' && metodo === 'POST') {
      const datos = leerToken(cuerpo.refreshToken || '')
      const u = datos && datos.tipo === 'refresh' && bd.usuarios.find((x) => x.correo === datos.sub)
      if (!u) return error(401, 'Correo o contraseña incorrectos.')
      return respuesta(200, emitirTokens(u))
    }
    if (id === 'me' && metodo === 'GET') {
      return requiere() || respuesta(200, sinPassword(usuario))
    }
    if (id === 'registro' && metodo === 'POST') {
      if (bd.usuarios.some((u) => u.run === cuerpo.run)) return error(409, 'Este RUN ya está registrado.')
      if (bd.usuarios.some((u) => u.correo.toLowerCase() === cuerpo.correo.toLowerCase()))
        return error(409, 'Este correo ya está registrado.')
      const nuevo = { ...cuerpo, tipo: 'Cliente' }
      bd.usuarios.push(nuevo)
      return respuesta(201, sinPassword(nuevo))
    }
  }

  // ---------------- CATEGORÍAS
  if (recurso === 'categorias' && metodo === 'GET') return respuesta(200, bd.categorias)

  // ---------------- PRODUCTOS
  if (recurso === 'productos') {
    const buscar = () => bd.productos.find((p) => p.id === String(id).toUpperCase())
    if (metodo === 'GET' && !id) {
      const categoria = params.get('categoria')
      const lista = categoria ? bd.productos.filter((p) => p.categoria === categoria) : bd.productos
      return respuesta(200, lista.map(productoRespuesta))
    }
    if (metodo === 'GET') {
      const p = buscar()
      return p ? respuesta(200, productoRespuesta(p)) : error(404, `Producto no encontrado: ${id}`)
    }
    const prohibido = requiere('ADMINISTRADOR')
    if (prohibido) return prohibido
    if (metodo === 'POST') {
      if (bd.productos.some((p) => p.id === cuerpo.id)) return error(409, 'Ya existe un producto con ese código.')
      const nuevo = { ...cuerpo, imagen: cuerpo.imagen || '/img/manzanas-fuji.jpg' }
      bd.productos.push(nuevo)
      return respuesta(201, productoRespuesta(nuevo))
    }
    const p = buscar()
    if (!p) return error(404, `Producto no encontrado: ${id}`)
    if (metodo === 'PUT') {
      Object.assign(p, cuerpo, { id: p.id, imagen: cuerpo.imagen || '/img/manzanas-fuji.jpg' })
      return respuesta(200, productoRespuesta(p))
    }
    if (metodo === 'DELETE') {
      if (bd.boletas.some((b) => b.detalles.some((d) => d.idProducto === p.id)))
        return error(400, 'No se puede eliminar: el producto tiene ventas registradas. Puedes dejar su stock en 0.')
      bd.productos = bd.productos.filter((x) => x !== p)
      return respuesta(204)
    }
  }

  // ---------------- USUARIOS (solo Administrador)
  if (recurso === 'usuarios') {
    const prohibido = requiere('ADMINISTRADOR')
    if (prohibido) return prohibido
    const buscar = () => bd.usuarios.find((u) => u.run === id)
    if (metodo === 'GET' && !id) return respuesta(200, bd.usuarios.map(sinPassword))
    if (metodo === 'GET') {
      const u = buscar()
      return u ? respuesta(200, sinPassword(u)) : error(404, `Usuario no encontrado: ${id}`)
    }
    if (metodo === 'POST') {
      if (bd.usuarios.some((u) => u.run === cuerpo.run)) return error(409, 'Este RUN ya está registrado.')
      if (bd.usuarios.some((u) => u.correo.toLowerCase() === cuerpo.correo.toLowerCase()))
        return error(409, 'Este correo ya está registrado.')
      bd.usuarios.push({ ...cuerpo })
      return respuesta(201, sinPassword(cuerpo))
    }
    const u = buscar()
    if (!u) return error(404, `Usuario no encontrado: ${id}`)
    if (metodo === 'PUT') {
      if (bd.usuarios.some((x) => x !== u && x.correo.toLowerCase() === cuerpo.correo.toLowerCase()))
        return error(409, 'Este correo ya está registrado.')
      const password = cuerpo.password ? cuerpo.password : u.password
      Object.assign(u, cuerpo, { run: u.run, password })
      return respuesta(200, sinPassword(u))
    }
    if (metodo === 'DELETE') {
      if (u.correo === usuario.correo) return error(400, 'No puedes eliminar tu propia cuenta.')
      bd.usuarios = bd.usuarios.filter((x) => x !== u)
      return respuesta(204)
    }
  }

  // ---------------- BOLETAS
  if (recurso === 'boletas') {
    if (metodo === 'POST' && !id) {
      const prohibido = requiere()
      if (prohibido) return prohibido
      const detalles = []
      for (const item of cuerpo.items) {
        const p = bd.productos.find((x) => x.id === item.idProducto)
        if (!p) return error(404, `Producto no encontrado: ${item.idProducto}`)
        if (p.precio === null) return error(400, `El producto '${p.nombre}' no tiene precio y no se puede vender.`)
        if (item.cantidad > (p.stock || 0))
          return error(400, `Stock insuficiente para '${p.nombre}'. Disponible: ${p.stock || 0}.`)
        detalles.push({ idProducto: p.id, nombreProducto: p.nombre, cantidad: item.cantidad,
          precioUnitario: p.precio, subtotal: p.precio * item.cantidad })
      }
      detalles.forEach((d) => {
        bd.productos.find((x) => x.id === d.idProducto).stock -= d.cantidad
      })
      const boleta = {
        id: bd.siguienteBoleta++,
        fecha: '2026-11-29T20:30:00',
        total: detalles.reduce((t, d) => t + d.subtotal, 0),
        estado: 'PAGADA',
        cliente: `${usuario.nombre} ${usuario.apellidos}`,
        correoCliente: usuario.correo,
        detalles,
      }
      bd.boletas.unshift(boleta)
      return respuesta(201, boleta)
    }
    if (id === 'mis-boletas') {
      return requiere() || respuesta(200, bd.boletas.filter((b) => b.correoCliente === usuario.correo))
    }
    if (metodo === 'GET') {
      const prohibido = requiere('ADMINISTRADOR', 'VENDEDOR')
      if (prohibido) return prohibido
      if (!id) return respuesta(200, bd.boletas)
      const b = bd.boletas.find((x) => x.id === Number(id))
      return b ? respuesta(200, b) : error(404, `Boleta no encontrada: ${id}`)
    }
    if (metodo === 'PUT' && partes[3] === 'estado') {
      const prohibido = requiere('ADMINISTRADOR')
      if (prohibido) return prohibido
      const b = bd.boletas.find((x) => x.id === Number(id))
      if (!b) return error(404, `Boleta no encontrada: ${id}`)
      b.estado = cuerpo.estado
      return respuesta(200, b)
    }
  }

  return error(404, `Ruta no encontrada en la API falsa: ${metodo} ${ruta}`)
}

// Llamar en beforeEach: limpia el navegador, reinicia los datos y activa el backend falso
export function instalarApiFalsa() {
  localStorage.clear()
  reiniciarBd()
  llamadas.length = 0
  return spyOn(window, 'fetch').and.callFake(manejar)
}

// Agrega una boleta de ejemplo directamente en la "BD"
export function crearBoletaEjemplo(correo = 'cliente@gmail.com') {
  const u = bd.usuarios.find((x) => x.correo === correo)
  const boleta = {
    id: bd.siguienteBoleta++,
    fecha: '2026-11-28T10:15:00',
    total: 3400,
    estado: 'PAGADA',
    cliente: `${u.nombre} ${u.apellidos}`,
    correoCliente: u.correo,
    detalles: [
      { idProducto: 'FR001', nombreProducto: 'Manzanas Fuji', cantidad: 2, precioUnitario: 1200, subtotal: 2400 },
      { idProducto: 'FR002', nombreProducto: 'Naranjas Valencia', cantidad: 1, precioUnitario: 1000, subtotal: 1000 },
    ],
  }
  bd.boletas.unshift(boleta)
  return boleta
}
