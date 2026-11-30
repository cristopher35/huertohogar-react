import { render, screen, fireEvent } from '@testing-library/react'
import App from './App'
import { instalarApiFalsa, bd } from './test-api'
import { iniciarSesion } from './services/authService'

// App usa BrowserRouter, que lee la dirección real del navegador;
// por eso se cambia la dirección con pushState antes de dibujarla.
function dibujarEn(ruta) {
  window.history.pushState({}, '', ruta)
  return render(<App />)
}

function escribir(etiqueta, valor) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })
}

async function ingresar(correo, password) {
  escribir('Correo', correo)
  escribir('Contraseña', password)
  fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
}

describe('App (rutas e integración con la API)', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  afterEach(() => {
    window.history.pushState({}, '', '/')
  })

  describe('cada ruta muestra su página', () => {
    it('/ muestra el menú y la página de inicio', () => {
      dibujarEn('/')
      expect(screen.getByRole('heading', { level: 1, name: 'HuertoHogar' })).toBeTruthy()
      expect(screen.getByRole('link', { name: 'Catálogo' })).toBeTruthy()
    })

    it('/catalogo muestra el catálogo', () => {
      dibujarEn('/catalogo')
      expect(screen.getByRole('heading', { level: 1, name: 'Catálogo de productos' })).toBeTruthy()
    })

    it('/producto/FR001 muestra el detalle del producto', async () => {
      dibujarEn('/producto/FR001')
      expect(await screen.findByRole('heading', { level: 1, name: 'Manzanas Fuji' })).toBeTruthy()
    })

    it('/carrito muestra el carrito vacío', () => {
      dibujarEn('/carrito')
      expect(screen.getByText('Tu carrito está vacío.')).toBeTruthy()
    })

    it('/registro muestra el formulario de registro', () => {
      dibujarEn('/registro')
      expect(screen.getByRole('heading', { level: 1, name: 'Crear cuenta' })).toBeTruthy()
    })

    it('/admin sin sesión redirige al login', () => {
      dibujarEn('/admin')
      expect(screen.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy()
    })

    it('/mis-compras sin sesión redirige al login', () => {
      dibujarEn('/mis-compras')
      expect(screen.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy()
    })
  })

  describe('sesión persistente', () => {
    it('al recargar la página la sesión sigue activa (se valida con /auth/me)', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      dibujarEn('/admin') // simula F5 en el panel
      expect(screen.getByRole('heading', { level: 1, name: '¡Hola Admin!' })).toBeTruthy()
      expect(screen.getByText('Cerrar sesión (Admin)')).toBeTruthy()
    })

    it('si el token ya no es válido al recargar, cierra la sesión y va al login', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      bd.usuarios = bd.usuarios.filter((u) => u.correo !== 'admin@duoc.cl')
      dibujarEn('/admin')
      expect(await screen.findByRole('heading', { level: 1, name: 'Ingresar' })).toBeTruthy()
    })
  })

  describe('restricciones por rol', () => {
    it('el vendedor que entra a /admin/usuarios es devuelto a la tienda', async () => {
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujarEn('/admin/usuarios')
      expect(screen.getByRole('heading', { level: 1, name: 'HuertoHogar' })).toBeTruthy()
    })

    it('el vendedor sí entra a la lista de órdenes', async () => {
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujarEn('/admin/ordenes')
      expect(await screen.findByText('Todavía no hay órdenes.')).toBeTruthy()
    })

    it('el vendedor no puede abrir el formulario de nuevo producto', async () => {
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujarEn('/admin/productos/nuevo')
      expect(screen.queryByRole('heading', { name: 'Nuevo producto' })).toBeNull()
    })
  })

  describe('flujos completos', () => {
    it('un cliente agrega un producto, inicia sesión y compra', async () => {
      const { container } = dibujarEn('/catalogo')
      await screen.findByText('Manzanas Fuji')

      fireEvent.change(screen.getByPlaceholderText('Buscar producto...'), { target: { value: 'manz' } })
      fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))
      expect(container.querySelector('.badge.bg-light').textContent).toBe('1')

      fireEvent.click(screen.getByRole('link', { name: /^Carrito/ }))
      expect(screen.getByText('Total: $1.200')).toBeTruthy()

      fireEvent.click(screen.getByRole('link', { name: 'Inicia sesión para comprar' }))
      await ingresar('cliente@gmail.com', 'cliente1')

      // vuelve al carrito ya con sesión
      fireEvent.click(await screen.findByRole('button', { name: 'Confirmar compra' }))
      expect(await screen.findByText('¡Compra realizada!')).toBeTruthy()
      expect(bd.boletas.length).toBe(1)

      fireEvent.click(screen.getByRole('link', { name: 'Ver mis compras' }))
      expect(await screen.findByText('Boleta N° 1')).toBeTruthy()
    })

    it('un administrador inicia sesión, entra al panel y navega a Productos', async () => {
      dibujarEn('/')
      fireEvent.click(screen.getByRole('link', { name: 'Ingresar' }))
      await ingresar('admin@duoc.cl', 'admin123')

      expect(await screen.findByRole('heading', { level: 1, name: '¡Hola Admin!' })).toBeTruthy()
      expect(screen.getByText('Cerrar sesión (Admin)')).toBeTruthy()

      fireEvent.click(screen.getByRole('link', { name: 'Productos' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Productos' })).toBeTruthy()
    })

    it('un cliente que inicia sesión no puede entrar al panel', async () => {
      dibujarEn('/login')
      await ingresar('cliente@gmail.com', 'cliente1')
      expect(await screen.findByText('Cerrar sesión (Cliente)')).toBeTruthy()
      expect(screen.queryByRole('link', { name: 'Panel' })).toBeNull()
    })
  })
})
