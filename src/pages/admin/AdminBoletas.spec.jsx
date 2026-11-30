import { screen, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import AdminBoletas from './AdminBoletas'
import AdminBoletaVer from './AdminBoletaVer'
import { renderConProviders } from '../../test-utils'
import { iniciarSesion } from '../../services/authService'
import { instalarApiFalsa, bd, crearBoletaEjemplo } from '../../test-api'

function dibujar(ruta) {
  return renderConProviders(
    <Routes>
      <Route path="/admin/ordenes" element={<AdminBoletas />} />
      <Route path="/admin/ordenes/:id" element={<AdminBoletaVer />} />
    </Routes>,
    { ruta }
  )
}

describe('Órdenes (AdminBoletas y AdminBoletaVer)', () => {
  beforeEach(() => {
    instalarApiFalsa()
  })

  describe('lista', () => {
    it('sin órdenes muestra el aviso', async () => {
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujar('/admin/ordenes')
      expect(await screen.findByText('Todavía no hay órdenes.')).toBeTruthy()
    })

    it('el vendedor ve la lista de órdenes con cliente, total y estado', async () => {
      crearBoletaEjemplo()
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujar('/admin/ordenes')
      expect(await screen.findByText('Cliente Demo')).toBeTruthy()
      expect(screen.getByText('$3.400')).toBeTruthy()
      expect(screen.getByText('PAGADA')).toBeTruthy()
      expect(screen.getByRole('link', { name: 'Ver' }).getAttribute('href')).toBe('/admin/ordenes/1')
    })

    it('si el backend falla muestra el error', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      bd.falloServidor = true
      dibujar('/admin/ordenes')
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })
  })

  describe('detalle', () => {
    it('muestra los productos, precios y total de la orden', async () => {
      crearBoletaEjemplo()
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujar('/admin/ordenes/1')
      expect(await screen.findByRole('heading', { name: 'Orden N° 1' })).toBeTruthy()
      expect(screen.getByText('Manzanas Fuji')).toBeTruthy()
      expect(screen.getByText('$2.400')).toBeTruthy()
      expect(screen.getByText('$3.400')).toBeTruthy()
      expect(screen.getByText('Cliente Demo (cliente@gmail.com)')).toBeTruthy()
    })

    it('el vendedor solo ve la orden: no puede cambiar el estado', async () => {
      crearBoletaEjemplo()
      await iniciarSesion('vendedor@duoc.cl', 'vend1234')
      dibujar('/admin/ordenes/1')
      await screen.findByRole('heading', { name: 'Orden N° 1' })
      expect(screen.queryByRole('button', { name: 'Guardar estado' })).toBeNull()
    })

    it('el administrador cambia el estado de la orden', async () => {
      crearBoletaEjemplo()
      await iniciarSesion('admin@duoc.cl', 'admin123')
      dibujar('/admin/ordenes/1')
      await screen.findByRole('heading', { name: 'Orden N° 1' })

      const boton = screen.getByRole('button', { name: 'Guardar estado' })
      expect(boton.disabled).toBe(true)
      fireEvent.change(screen.getByLabelText('Nuevo estado'), { target: { value: 'DESPACHADA' } })
      fireEvent.click(boton)

      expect(await screen.findByText('DESPACHADA', { selector: '.badge' })).toBeTruthy()
      expect(bd.boletas[0].estado).toBe('DESPACHADA')
    })

    it('si falla el cambio de estado muestra el error', async () => {
      crearBoletaEjemplo()
      await iniciarSesion('admin@duoc.cl', 'admin123')
      dibujar('/admin/ordenes/1')
      await screen.findByRole('heading', { name: 'Orden N° 1' })
      fireEvent.change(screen.getByLabelText('Nuevo estado'), { target: { value: 'ENTREGADA' } })
      bd.falloServidor = true
      fireEvent.click(screen.getByRole('button', { name: 'Guardar estado' }))
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })

    it('una orden anulada ya no se puede modificar', async () => {
      crearBoletaEjemplo().estado = 'ANULADA'
      await iniciarSesion('admin@duoc.cl', 'admin123')
      dibujar('/admin/ordenes/1')
      await screen.findByRole('heading', { name: 'Orden N° 1' })
      expect(screen.queryByRole('button', { name: 'Guardar estado' })).toBeNull()
    })

    it('con un número que no existe muestra "Orden no encontrada"', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      dibujar('/admin/ordenes/99')
      expect(await screen.findByText('Orden no encontrada')).toBeTruthy()
    })

    it('si el backend falla al cargar muestra el error', async () => {
      await iniciarSesion('admin@duoc.cl', 'admin123')
      bd.falloServidor = true
      dibujar('/admin/ordenes/1')
      expect(await screen.findByText('Error interno del servidor')).toBeTruthy()
    })
  })
})
