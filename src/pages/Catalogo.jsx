import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import { Cargando, MensajeError } from '../components/Cargando'
import { obtenerProductos, obtenerCategorias } from '../services/productosService'
import { useCarrito } from '../context/CarritoContext'
import { useCargar } from '../hooks/useCargar'

function Catalogo() {
  // Productos y categorías se piden al backend en paralelo
  const { datos, cargando, error } = useCargar(async () => {
    const [productos, categorias] = await Promise.all([obtenerProductos(), obtenerCategorias()])
    return { productos, categorias }
  })
  const [categoria, setCategoria] = useState('Todas')
  const [busqueda, setBusqueda] = useState('')
  const [mensaje, setMensaje] = useState('')
  const { agregar } = useCarrito()

  const productos = datos ? datos.productos : []
  const categorias = datos ? datos.categorias : []

  // Lista derivada: se recalcula sola cuando cambia un estado
  const productosFiltrados = productos.filter((p) => {
    const coincideCategoria = categoria === 'Todas' || p.categoria === categoria
    const coincideBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    return coincideCategoria && coincideBusqueda
  })

  const manejarAgregar = (producto, cantidad) => {
    agregar(producto, cantidad)
    setMensaje(`${cantidad} x ${producto.nombre} agregado al carrito`)
  }

  return (
    <>
      <h1 className="h3 mb-3">Catálogo de productos</h1>

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <input
            type="text"
            className="form-control"
            placeholder="Buscar producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="col-12 col-md-6">
          <select className="form-select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="Todas">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.nombre}>{c.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
      {cargando && <Cargando texto="Cargando productos..." />}
      <MensajeError mensaje={error} />

      <div className="row g-3">
        {productosFiltrados.map((p) => (
          <div key={p.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
            <ProductCard producto={p} onAgregar={manejarAgregar} />
          </div>
        ))}
        {!cargando && !error && productosFiltrados.length === 0 && (
          <p className="text-muted">No se encontraron productos.</p>
        )}
      </div>
    </>
  )
}

export default Catalogo
