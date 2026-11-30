import {
  api,
  ApiError,
  guardarTokens,
  obtenerTokens,
  borrarTokens,
  tokenExpirado,
  renovarToken,
  EVENTO_SESION_EXPIRADA,
} from './api'
import { instalarApiFalsa, tokenFalso, llamadas, bd } from '../test-api'

describe('api (cliente HTTP con JWT)', () => {
  let fetchEspia

  beforeEach(() => {
    fetchEspia = instalarApiFalsa()
  })

  describe('tokens', () => {
    it('guarda, lee y borra los tokens', () => {
      guardarTokens('a', 'r')
      expect(obtenerTokens()).toEqual({ accessToken: 'a', refreshToken: 'r' })
      borrarTokens()
      expect(obtenerTokens()).toBeNull()
    })

    it('si lo guardado está corrupto, no hay tokens', () => {
      localStorage.setItem('huertohogar_tokens', '{malo')
      expect(obtenerTokens()).toBeNull()
    })

    it('detecta si un JWT está vencido leyendo su "exp"', () => {
      expect(tokenExpirado(tokenFalso('a@duoc.cl', { segundos: 600 }))).toBe(false)
      expect(tokenExpirado(tokenFalso('a@duoc.cl', { segundos: -5 }))).toBe(true)
    })

    it('un token sin formato JWT se considera vencido', () => {
      expect(tokenExpirado('no-es-un-jwt')).toBe(true)
    })

    it('un token sin "exp" se considera vencido', () => {
      expect(tokenExpirado(`x.${btoa('{}')}.y`)).toBe(true)
    })
  })

  describe('peticiones', () => {
    it('GET público no envía la cabecera Authorization', async () => {
      const productos = await api.get('/v1/productos', { auth: false })
      expect(productos.length).toBe(8)
      expect(llamadas[0].cabeceras.Authorization).toBeUndefined()
    })

    it('con sesión envía "Authorization: Bearer <token>"', async () => {
      const token = tokenFalso('admin@duoc.cl')
      guardarTokens(token, tokenFalso('admin@duoc.cl', { tipo: 'refresh' }))
      await api.get('/v1/usuarios')
      expect(llamadas[0].cabeceras.Authorization).toBe(`Bearer ${token}`)
    })

    it('envía el cuerpo como JSON', async () => {
      guardarTokens(tokenFalso('admin@duoc.cl'), tokenFalso('admin@duoc.cl', { tipo: 'refresh' }))
      await api.post('/v1/productos', { id: 'NU001', nombre: 'Nuevo', categoria: 'Frutas Frescas', precio: 1, stock: 1 })
      expect(llamadas[0].cabeceras['Content-Type']).toBe('application/json')
      expect(llamadas[0].cuerpo.id).toBe('NU001')
    })

    it('una respuesta 204 devuelve null', async () => {
      guardarTokens(tokenFalso('admin@duoc.cl'), tokenFalso('admin@duoc.cl', { tipo: 'refresh' }))
      expect(await api.delete('/v1/productos/FR001')).toBeNull()
    })

    it('convierte un error del backend en ApiError con estado y mensaje', async () => {
      await expectAsync(api.get('/v1/productos/NOEXISTE', { auth: false })).toBeRejectedWith(
        jasmine.objectContaining({ estado: 404 })
      )
      try {
        await api.get('/v1/productos/NOEXISTE', { auth: false })
      } catch (e) {
        expect(e instanceof ApiError).toBe(true)
        expect(e.message).toBe('Producto no encontrado: NOEXISTE')
      }
    })

    it('sin conexión lanza un error claro (estado 0)', async () => {
      bd.sinConexion = true
      try {
        await api.get('/v1/productos', { auth: false })
        fail('debía fallar')
      } catch (e) {
        expect(e.estado).toBe(0)
        expect(e.message).toContain('No se pudo conectar con el servidor')
      }
    })

    it('si el error no trae JSON usa un mensaje genérico', async () => {
      fetchEspia.and.returnValue(
        Promise.resolve({ ok: false, status: 502, json: () => Promise.reject(new Error('x')) })
      )
      try {
        await api.get('/v1/productos', { auth: false })
        fail('debía fallar')
      } catch (e) {
        expect(e.message).toBe('Error 502 al comunicarse con el servidor.')
      }
    })

    it('una respuesta 200 sin cuerpo devuelve null', async () => {
      fetchEspia.and.returnValue(Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('') }))
      expect(await api.put('/v1/algo', {}, { auth: false })).toBeNull()
    })
  })

  describe('renovación del token (refresh)', () => {
    it('si el access token venció, lo renueva antes de la petición', async () => {
      guardarTokens(
        tokenFalso('admin@duoc.cl', { segundos: -60 }),
        tokenFalso('admin@duoc.cl', { tipo: 'refresh', segundos: 3600 })
      )
      const usuarios = await api.get('/v1/usuarios')
      expect(usuarios.length).toBe(3)
      expect(llamadas.map((l) => l.ruta)).toEqual(['/v1/auth/refresh', '/v1/usuarios'])
      expect(tokenExpirado(obtenerTokens().accessToken)).toBe(false)
    })

    it('si el backend responde 401, renueva y reintenta una vez', async () => {
      // token con formato válido pero que el backend rechaza (firma distinta)
      const rechazado = tokenFalso('admin@duoc.cl').replace('firma-falsa', 'otra-firma')
      guardarTokens(rechazado, tokenFalso('admin@duoc.cl', { tipo: 'refresh' }))
      const usuarios = await api.get('/v1/usuarios')
      expect(usuarios.length).toBe(3)
      expect(llamadas.map((l) => l.ruta)).toEqual(['/v1/usuarios', '/v1/auth/refresh', '/v1/usuarios'])
    })

    it('si el refresh también vence, borra los tokens y avisa que la sesión expiró', async () => {
      const aviso = jasmine.createSpy('aviso')
      window.addEventListener(EVENTO_SESION_EXPIRADA, aviso)
      guardarTokens(
        tokenFalso('admin@duoc.cl', { segundos: -60 }),
        tokenFalso('admin@duoc.cl', { tipo: 'refresh', segundos: -60 })
      )
      await expectAsync(api.get('/v1/usuarios')).toBeRejectedWith(jasmine.any(ApiError))
      expect(obtenerTokens()).toBeNull()
      expect(aviso).toHaveBeenCalled()
      window.removeEventListener(EVENTO_SESION_EXPIRADA, aviso)
    })

    it('si el backend rechaza el refresh tras un 401, avisa que la sesión expiró', async () => {
      const aviso = jasmine.createSpy('aviso')
      window.addEventListener(EVENTO_SESION_EXPIRADA, aviso)
      const rechazado = tokenFalso('admin@duoc.cl').replace('firma-falsa', 'otra')
      const refreshRechazado = tokenFalso('admin@duoc.cl', { tipo: 'refresh' }).replace('firma-falsa', 'otra')
      guardarTokens(rechazado, refreshRechazado)
      await expectAsync(api.get('/v1/usuarios')).toBeRejected()
      expect(aviso).toHaveBeenCalled()
      window.removeEventListener(EVENTO_SESION_EXPIRADA, aviso)
    })

    it('si tras renovar el backend vuelve a responder 401, cierra la sesión', async () => {
      const aviso = jasmine.createSpy('aviso')
      window.addEventListener(EVENTO_SESION_EXPIRADA, aviso)
      guardarTokens(tokenFalso('admin@duoc.cl'), tokenFalso('admin@duoc.cl', { tipo: 'refresh' }))
      const refrescar = { ok: true, status: 200, json: async () => ({
        accessToken: tokenFalso('admin@duoc.cl'), refreshToken: tokenFalso('admin@duoc.cl', { tipo: 'refresh' }) }) }
      const noAutorizado = { ok: false, status: 401, json: async () => ({ mensaje: 'Debes iniciar sesión' }) }
      fetchEspia.and.callFake(async (url) => (String(url).includes('refresh') ? refrescar : noAutorizado))
      await expectAsync(api.get('/v1/usuarios')).toBeRejected()
      expect(aviso).toHaveBeenCalled()
      window.removeEventListener(EVENTO_SESION_EXPIRADA, aviso)
    })

    it('renovarToken sin tokens guardados falla con 401', async () => {
      await expectAsync(renovarToken()).toBeRejectedWith(jasmine.objectContaining({ estado: 401 }))
    })

    it('varias peticiones simultáneas comparten una sola renovación', async () => {
      guardarTokens(
        tokenFalso('admin@duoc.cl', { segundos: -60 }),
        tokenFalso('admin@duoc.cl', { tipo: 'refresh' })
      )
      await Promise.all([api.get('/v1/usuarios'), api.get('/v1/boletas')])
      expect(llamadas.filter((l) => l.ruta === '/v1/auth/refresh').length).toBe(1)
    })
  })
})
