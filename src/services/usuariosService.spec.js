import {
  registrarCliente,
  obtenerUsuarios,
  obtenerUsuarioPorRun,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario,
} from './usuariosService'
import { iniciarSesion } from './authService'
import { instalarApiFalsa, bd } from '../test-api'

const NUEVO = {
  run: '190110222', nombre: 'Ana', apellidos: 'Pérez', correo: 'ana@gmail.com', password: 'clave1',
  tipo: 'Vendedor', region: '', comuna: '', direccion: 'Calle 1',
}

describe('usuariosService', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  it('el registro público crea siempre un Cliente', async () => {
    const creado = await registrarCliente({ ...NUEVO, tipo: 'Administrador' })
    expect(creado.tipo).toBe('Cliente')
    expect(creado.password).toBeUndefined()
  })

  it('el registro rechaza un RUN repetido con 409', async () => {
    await expectAsync(registrarCliente({ ...NUEVO, run: '111111111' })).toBeRejectedWith(
      jasmine.objectContaining({ estado: 409, message: 'Este RUN ya está registrado.' })
    )
  })

  it('un cliente no puede listar usuarios (403)', async () => {
    await iniciarSesion('cliente@gmail.com', 'cliente1')
    await expectAsync(obtenerUsuarios()).toBeRejectedWith(jasmine.objectContaining({ estado: 403 }))
  })

  it('el administrador lista usuarios sin contraseñas', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    const usuarios = await obtenerUsuarios()
    expect(usuarios.length).toBe(3)
    expect(usuarios.every((u) => u.password === undefined)).toBe(true)
  })

  it('busca por RUN y devuelve null si no existe', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    expect((await obtenerUsuarioPorRun('222222222')).nombre).toBe('Vendedor')
    expect(await obtenerUsuarioPorRun('999999999')).toBeNull()
  })

  it('otros errores al buscar por RUN se propagan', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    bd.falloServidor = true
    await expectAsync(obtenerUsuarioPorRun('222222222')).toBeRejected()
  })

  it('el administrador crea, edita y elimina un usuario', async () => {
    await iniciarSesion('admin@duoc.cl', 'admin123')
    await crearUsuario(NUEVO)
    expect(bd.usuarios.find((u) => u.run === '190110222').tipo).toBe('Vendedor')

    await actualizarUsuario('190110222', { ...NUEVO, nombre: 'Ana María', password: '' })
    const editado = bd.usuarios.find((u) => u.run === '190110222')
    expect(editado.nombre).toBe('Ana María')
    expect(editado.password).toBe('clave1') // contraseña vacía = no se cambia

    await eliminarUsuario('190110222')
    expect(bd.usuarios.some((u) => u.run === '190110222')).toBe(false)
  })
})
