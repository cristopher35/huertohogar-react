import { iniciarSesion, cerrarSesion, sesionActual, tieneRol, verificarSesion } from './authService'
import { obtenerTokens, guardarTokens } from './api'
import { instalarApiFalsa, bd, tokenFalso } from '../test-api'

describe('authService', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('no hay sesión al comienzo', () => {
    expect(sesionActual()).toBeNull()
  })

  it('inicia sesión con credenciales correctas y guarda el JWT', async () => {
    const sesion = await iniciarSesion('admin@duoc.cl', 'admin123')
    expect(sesion.tipo).toBe('Administrador')
    expect(sesionActual().tipo).toBe('Administrador')
    expect(obtenerTokens().accessToken).toBeTruthy()
    expect(obtenerTokens().refreshToken).toBeTruthy()
  })

  it('no distingue mayúsculas en el correo', async () => {
    expect(await iniciarSesion('ADMIN@DUOC.CL', 'admin123')).not.toBeNull()
  })

  it('rechaza una contraseña incorrecta y no crea sesión', async () => {
    expect(await iniciarSesion('admin@duoc.cl', 'mala')).toBeNull()
    expect(sesionActual()).toBeNull()
    expect(obtenerTokens()).toBeNull()
  })

  it('rechaza un correo que no existe', async () => {
    expect(await iniciarSesion('nadie@gmail.com', 'admin123')).toBeNull()
  })

  it('si el servidor no responde, lanza el error para mostrarlo', async () => {
    bd.sinConexion = true
    await expectAsync(iniciarSesion('admin@duoc.cl', 'admin123')).toBeRejectedWithError(/No se pudo conectar/)
  })

  it('la sesión guardada no incluye la contraseña', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    expect(Object.keys(sesionActual()).sort()).toEqual(['correo', 'nombre', 'tipo'])
  })

  it('cierra la sesión y borra los tokens', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    cerrarSesion()
    expect(sesionActual()).toBeNull()
    expect(obtenerTokens()).toBeNull()
  })

  it('sin tokens no se considera la sesión aunque existan datos guardados', () => {
    localStorage.setItem('huertohogar_sesion', JSON.stringify({ correo: 'x', nombre: 'x', tipo: 'Administrador' }))
    expect(sesionActual()).toBeNull()
  })

  it('una sesión guardada corrupta se ignora', () => {
    guardarTokens('a', 'b')
    localStorage.setItem('huertohogar_sesion', '{malo')
    expect(sesionActual()).toBeNull()
  })

  it('tieneRol responde según el tipo de usuario', async () => {
    await iniciarSesion('vendedor@duoc.cl', 'vend1234')
    expect(tieneRol(['Administrador', 'Vendedor'])).toBe(true)
    expect(tieneRol(['Administrador'])).toBe(false)
  })

  it('tieneRol es falso si no hay sesión', () => {
    expect(tieneRol(['Administrador', 'Vendedor', 'Cliente'])).toBe(false)
  })

  describe('verificarSesion (al recargar la página)', () => {
    it('sin sesión devuelve null sin llamar al backend', async () => {
      expect(await verificarSesion()).toBeNull()
      expect(window.fetch).not.toHaveBeenCalled()
    })

    it('con token válido confirma la sesión y actualiza el rol desde el backend', async () => {
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      bd.usuarios.find((u) => u.correo === 'vendedor@duoc.cl').tipo = 'Administrador'
      const sesion = await verificarSesion()
      expect(sesion.tipo).toBe('Administrador')
    })

    it('si el usuario ya no existe, cierra la sesión', async () => {
      await iniciarSesion('cliente@gmail.com', 'cliente1')
      bd.usuarios = bd.usuarios.filter((u) => u.correo !== 'cliente@gmail.com')
      expect(await verificarSesion()).toBeNull()
      expect(sesionActual()).toBeNull()
    })

    it('si los tokens vencieron y no se pueden renovar, cierra la sesión', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      guardarTokens(
        tokenFalso('admin@duoc.cl', { segundos: -60 }),
        tokenFalso('admin@duoc.cl', { tipo: 'refresh', segundos: -60 })
      )
      expect(await verificarSesion()).toBeNull()
    })

    it('si no hay conexión mantiene la sesión local', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      bd.sinConexion = true
      expect((await verificarSesion()).tipo).toBe('Administrador')
    })
  })
})
