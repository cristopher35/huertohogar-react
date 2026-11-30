import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Cargando, MensajeError } from '../components/Cargando'
import { obtenerProductoPorId } from '../services/productosService'
import { useCarrito } from '../context/CarritoContext'
import { useCargar } from '../hooks/useCargar'
import { formatearPrecio } from '../utils/formatearPrecio'
import { rutaImagen } from '../utils/rutaBase'

function DetalleProducto() {
  // useParams lee el valor de ":id" desde la dirección (/producto/FR001)
  const { id } = useParams()
  const { datos: producto, cargando, error } = useCargar(() => obtenerProductoPorId(id), [id])

  const [cantidad, setCantidad] = useState(1)
  const [mensaje, setMensaje] = useState('')
  const { agregar } = useCarrito()

  if (cargando) return <Cargando />
  if (error) return <MensajeError mensaje={error} />

  if (!producto) {
    return (
      <>
        <h1 className="h3 mb-3">Producto no encontrado</h1>
        <Link to="/catalogo" className="btn btn-success">Volver al catálogo</Link>
      </>
    )
  }

  const tienePrecio = producto.precio !== null
  const disponible = tienePrecio && producto.stock > 0

  const manejarAgregar = () => {
    agregar(producto, cantidad)
    setMensaje(`${cantidad} x ${producto.nombre} agregado al carrito`)
    setCantidad(1)
  }

  return (
    <>
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/catalogo">Catálogo</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{producto.nombre}</li>
        </ol>
      </nav>

      <div className="row g-4">
        <div className="col-12 col-md-6">
          <img src={rutaImagen(producto.imagen)} alt={producto.nombre} className="img-fluid rounded shadow-sm" />
        </div>

        <div className="col-12 col-md-6">
          <span className="badge bg-success mb-2">{producto.categoria}</span>
          <h1 className="h3">{producto.nombre}</h1>
          <p>{producto.descripcion}</p>

          {tienePrecio ? (
            <>
              <p className="h4">
                {formatearPrecio(producto.precio)} <small className="text-muted fs-6">/ {producto.unidad}</small>
              </p>
              <p className="text-muted">Stock disponible: {producto.stock}</p>
            </>
          ) : (
            <p className="text-muted">Precio y stock no disponibles.</p>
          )}

          <div className="d-flex gap-2 mb-3" style={{ maxWidth: '320px' }}>
            <input
              type="number"
              min="1"
              max={producto.stock || undefined}
              className="form-control"
              style={{ maxWidth: '90px' }}
              value={cantidad}
              disabled={!disponible}
              onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))}
              aria-label="Cantidad"
            />
            <button className="btn btn-success flex-grow-1" disabled={!disponible} onClick={manejarAgregar}>
              Agregar al carrito
            </button>
          </div>

          {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
        </div>
      </div>
    </>
  )
}

export default DetalleProducto
