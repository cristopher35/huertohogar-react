import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import UsuarioForm from './UsuarioForm'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd } from '../../test-api'

// El mismo formulario atiende dos rutas: crear (sin run) y editar (con run)
function dibujar(ruta) {
  return renderConProviders(
    <Routes>
      <Route path="/admin/usuarios/nuevo" element={<UsuarioForm />} />
      <Route path="/admin/usuarios/:run/editar" element={<UsuarioForm />} />
      <Route path="/admin/usuarios" element={<p>Lista de usuarios</p>} />
    </Routes>,
    { ruta }
  )
}

const esperarFormulario = () => screen.findByRole('button', { name: 'Guardar usuario' })

function escribir(etiqueta, valor) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })
}

function guardar() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar usuario' }))
}

const buscarEnBd = (run) => bd.usuarios.find((u) => u.run === run) || null

// Datos válidos para crear un usuario; "cambios" permite reemplazar alguno
function completarNuevo(cambios = {}) {
  const datos = {
    'RUN (sin puntos ni guion)': '12345678-5',
    Nombre: 'Ana',
    Apellidos: 'Pérez',
    Correo: 'ana@gmail.com',
    'Contraseña (4 a 10 caracteres)': 'clave1',
    'Confirmar contraseña': 'clave1',
    'Tipo de usuario': 'Vendedor',
    Dirección: 'Calle 1',
    ...cambios,
  }
  Object.entries(datos).forEach(([etiqueta, valor]) => escribir(etiqueta, valor))
}

describe('UsuarioForm', () => {
  beforeEach(async () => {
    instalarApiFalsa()
    await iniciarSesion('admin@duoc.cl', 'admin123')
  })

  describe('al crear', () => {
    it('muestra el título "Nuevo usuario" y el RUN habilitado', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      expect(screen.getByRole('heading', { name: 'Nuevo usuario' })).toBeTruthy()
      expect(screen.getByLabelText('RUN (sin puntos ni guion)').disabled).toBe(false)
    })

    it('al guardar vacío muestra los errores y no crea nada', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      guardar()
      expect(screen.getByText(/RUN inválido/)).toBeTruthy()
      expect(screen.getByText('Selecciona un tipo de usuario.')).toBeTruthy()
      expect(screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.')).toBeTruthy()
      expect(bd.usuarios.length).toBe(3)
    })

    it('si el backend responde que el RUN ya existe, lo muestra en el campo', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      completarNuevo({ 'RUN (sin puntos ni guion)': '111111111' })
      guardar()
      expect(await screen.findByText('Este RUN ya está registrado.')).toBeTruthy()
    })

    it('si el backend responde que el correo ya existe, lo muestra en el campo', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      completarNuevo({ Correo: 'admin@duoc.cl' })
      guardar()
      expect(await screen.findByText('Este correo ya está registrado.')).toBeTruthy()
    })

    it('otros errores del backend se muestran arriba del formulario', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      completarNuevo()
      bd.falloServidor = true
      guardar()
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })

    it('con datos válidos crea el usuario con el tipo elegido y vuelve a la lista', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      completarNuevo()
      guardar()
      expect(await screen.findByText('Lista de usuarios')).toBeTruthy()
      const creado = buscarEnBd('123456785')
      expect(creado.nombre).toBe('Ana')
      expect(creado.tipo).toBe('Vendedor')
      expect(bd.usuarios.length).toBe(4)
    })

    it('la comuna depende de la región elegida (select en cascada)', async () => {
      dibujar('/admin/usuarios/nuevo')
      await esperarFormulario()
      expect(screen.getByLabelText('Comuna (opcional)').disabled).toBe(true)
      escribir('Región (opcional)', 'Región del Biobío')
      expect(screen.getByLabelText('Comuna (opcional)').disabled).toBe(false)
      expect(screen.getByRole('option', { name: 'Concepción' })).toBeTruthy()
      expect(screen.queryByRole('option', { name: 'Valparaíso' })).toBeNull()
    })
  })

  describe('al editar', () => {
    it('carga los datos desde el backend, bloquea el RUN y deja la contraseña en blanco', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      expect(screen.getByRole('heading', { name: 'Editar usuario' })).toBeTruthy()
      expect(screen.getByLabelText('RUN (sin puntos ni guion)').value).toBe('222222222')
      expect(screen.getByLabelText('RUN (sin puntos ni guion)').disabled).toBe(true)
      expect(screen.getByLabelText('Nombre').value).toBe('Vendedor')
      expect(screen.getByLabelText('Contraseña (en blanco para no cambiarla)').value).toBe('')
    })

    it('exige una dirección, incluso en los usuarios de ejemplo que no la tienen', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      guardar()
      expect(screen.getByText('Dirección requerida (máximo 300 caracteres).')).toBeTruthy()
    })

    it('con la contraseña en blanco guarda los cambios y conserva la contraseña', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      escribir('Apellidos', 'Nuevo')
      escribir('Dirección', 'Calle 5')
      guardar()
      expect(await screen.findByText('Lista de usuarios')).toBeTruthy()
      const editado = buscarEnBd('222222222')
      expect(editado.apellidos).toBe('Nuevo')
      expect(editado.password).toBe('vend1234') // no cambió
      expect(bd.usuarios.length).toBe(3) // no se duplicó
    })

    it('si se escribe una contraseña nueva, la reemplaza', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      escribir('Dirección', 'Calle 5')
      escribir('Contraseña (en blanco para no cambiarla)', 'nueva1')
      escribir('Confirmar contraseña', 'nueva1')
      guardar()
      await screen.findByText('Lista de usuarios')
      expect(buscarEnBd('222222222').password).toBe('nueva1')
    })

    it('no permite usar el correo de otro usuario', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      escribir('Dirección', 'Calle 5')
      escribir('Correo', 'admin@duoc.cl')
      guardar()
      expect(await screen.findByText('Este correo ya está registrado.')).toBeTruthy()
    })

    it('el administrador no puede cambiar el tipo de su propia cuenta', async () => {
      dibujar('/admin/usuarios/111111111/editar')
      await esperarFormulario()
      expect(screen.getByLabelText('Tipo de usuario').disabled).toBe(true)
      expect(screen.getByText('No puedes cambiar el tipo de tu propia cuenta.')).toBeTruthy()
    })

    it('el tipo de otro usuario sí se puede cambiar', async () => {
      dibujar('/admin/usuarios/222222222/editar')
      await esperarFormulario()
      expect(screen.getByLabelText('Tipo de usuario').disabled).toBe(false)
    })

    it('con un RUN que no existe muestra "Usuario no encontrado"', async () => {
      dibujar('/admin/usuarios/999999999/editar')
      expect(await screen.findByText('Usuario no encontrado')).toBeTruthy()
    })

    it('si el backend falla al cargar muestra el error', async () => {
      bd.falloServidor = true
      dibujar('/admin/usuarios/222222222/editar')
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })
  })

  it('el botón Cancelar vuelve a la lista', async () => {
    dibujar('/admin/usuarios/nuevo')
    await esperarFormulario()
    expect(screen.getByRole('link', { name: 'Cancelar' }).getAttribute('href')).toBe('/admin/usuarios')
  })
})
