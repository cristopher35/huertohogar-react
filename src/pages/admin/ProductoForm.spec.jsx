import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import ProductoForm from './ProductoForm'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd } from '../../test-api'

// El mismo formulario atiende dos rutas: crear (sin id) y editar (con id)
function dibujar(ruta) {
  return renderConProviders(
    <Routes>
      <Route path="/admin/productos/nuevo" element={<ProductoForm />} />
      <Route path="/admin/productos/:id/editar" element={<ProductoForm />} />
      <Route path="/admin/productos" element={<p>Lista de productos</p>} />
    </Routes>,
    { ruta }
  )
}

// Espera a que el formulario termine de cargar los datos del backend
const esperarFormulario = () => screen.findByRole('button', { name: 'Guardar producto' })

function escribir(etiqueta, valor) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })
}

function guardar() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
}

const buscarEnBd = (id) => bd.productos.find((p) => p.id === id) || null

describe('ProductoForm', () => {
  beforeEach(async () => {
    instalarApiFalsa()
    await iniciarSesion('admin@duoc.cl', 'admin123')
  })

  describe('al crear', () => {
    it('muestra el título "Nuevo producto", el código habilitado y las categorías del backend', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      expect(screen.getByRole('heading', { name: 'Nuevo producto' })).toBeTruthy()
      expect(screen.getByLabelText('Código de producto').disabled).toBe(false)
      expect(screen.getByRole('option', { name: 'Productos Lácteos' })).toBeTruthy()
    })

    it('al guardar vacío muestra los errores y no llama al backend', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      const llamadasAntes = window.fetch.calls.count()
      guardar()
      expect(screen.getByText('El código debe tener al menos 3 caracteres.')).toBeTruthy()
      expect(screen.getByText('Selecciona una categoría.')).toBeTruthy()
      expect(screen.getByLabelText('Nombre').classList.contains('is-invalid')).toBe(true)
      expect(window.fetch.calls.count()).toBe(llamadasAntes)
    })

    it('rechaza una descripción de más de 500 caracteres', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      escribir('Descripción (opcional)', 'x'.repeat(501))
      guardar()
      expect(screen.getByText('Máximo 500 caracteres.')).toBeTruthy()
    })

    it('si el backend responde 409 (código repetido) lo muestra en el campo', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      escribir('Código de producto', 'FR001')
      escribir('Nombre', 'Repetido')
      escribir('Precio (CLP)', '900')
      escribir('Stock', '20')
      escribir('Categoría', 'Frutas Frescas')
      guardar()
      expect(await screen.findByText('Ya existe un producto con ese código.')).toBeTruthy()
    })

    it('con datos válidos crea el producto en el backend y vuelve a la lista', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      escribir('Código de producto', 'test1')
      escribir('Nombre', 'Peras')
      escribir('Precio (CLP)', '900')
      escribir('Unidad de venta (ej: kilo)', ' kilo ')
      escribir('Stock', '20')
      escribir('Stock crítico (opcional)', '5')
      escribir('Categoría', 'Frutas Frescas')
      guardar()

      expect(await screen.findByText('Lista de productos')).toBeTruthy()
      const guardado = buscarEnBd('TEST1') // el código se envía en mayúsculas
      expect(guardado.nombre).toBe('Peras')
      expect(guardado.precio).toBe(900) // se envía como número, no como texto
      expect(guardado.unidad).toBe('kilo') // sin espacios sobrantes
      expect(guardado.stockCritico).toBe(5)
      expect(guardado.imagen).toBe('/img/manzanas-fuji.jpg') // imagen por defecto
    })

    it('si el backend falla muestra el error y no navega', async () => {
      dibujar('/admin/productos/nuevo')
      await esperarFormulario()
      escribir('Código de producto', 'TEST9')
      escribir('Nombre', 'Peras')
      escribir('Precio (CLP)', '900')
      escribir('Stock', '20')
      escribir('Categoría', 'Frutas Frescas')
      bd.falloServidor = true
      guardar()
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
      expect(screen.queryByText('Lista de productos')).toBeNull()
    })
  })

  describe('al editar', () => {
    it('carga los datos del producto desde el backend y bloquea el código', async () => {
      dibujar('/admin/productos/FR001/editar')
      await esperarFormulario()
      expect(screen.getByRole('heading', { name: 'Editar producto' })).toBeTruthy()
      expect(screen.getByLabelText('Código de producto').value).toBe('FR001')
      expect(screen.getByLabelText('Código de producto').disabled).toBe(true)
      expect(screen.getByLabelText('Nombre').value).toBe('Manzanas Fuji')
    })

    it('un producto sin precio ni stock deja esos campos vacíos', async () => {
      dibujar('/admin/productos/PL001/editar')
      await esperarFormulario()
      expect(screen.getByLabelText('Precio (CLP)').value).toBe('')
      expect(screen.getByLabelText('Stock').value).toBe('')
      expect(screen.getByLabelText('Unidad de venta (ej: kilo)').value).toBe('')
    })

    it('guarda los cambios con PUT sin duplicar el producto', async () => {
      dibujar('/admin/productos/FR001/editar')
      await esperarFormulario()
      escribir('Precio (CLP)', '1500')
      guardar()
      expect(await screen.findByText('Lista de productos')).toBeTruthy()
      expect(buscarEnBd('FR001').precio).toBe(1500)
      expect(bd.productos.length).toBe(8)
    })

    it('con un código que no existe muestra "Producto no encontrado"', async () => {
      dibujar('/admin/productos/NOEXISTE/editar')
      expect(await screen.findByText('Producto no encontrado')).toBeTruthy()
    })

    it('si el backend falla al cargar muestra el error', async () => {
      bd.falloServidor = true
      dibujar('/admin/productos/FR001/editar')
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })
  })

  it('el botón Cancelar vuelve a la lista', async () => {
    dibujar('/admin/productos/nuevo')
    await esperarFormulario()
    expect(screen.getByRole('link', { name: 'Cancelar' }).getAttribute('href')).toBe('/admin/productos')
  })
})
