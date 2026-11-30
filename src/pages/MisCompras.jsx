import { Link } from 'react-router-dom'
import { Cargando, MensajeError } from '../components/Cargando'
import { obtenerMisBoletas } from '../services/boletasService'
import { useCargar } from '../hooks/useCargar'
import { formatearPrecio } from '../utils/formatearPrecio'
import { formatearFecha } from '../utils/formatearFecha'

// Historial de compras del usuario conectado: GET /api/v1/boletas/mis-boletas
function MisCompras() {
  const { datos: boletas, cargando, error } = useCargar(() => obtenerMisBoletas())

  return (
    <>
      <h1 className="h3 mb-3">Mis compras</h1>
      {cargando && <Cargando />}
      <MensajeError mensaje={error} />
      {boletas && boletas.length === 0 && (
        <>
          <p className="text-muted">Aún no tienes compras.</p>
          <Link to="/catalogo" className="btn btn-success">Ir al catálogo</Link>
        </>
      )}
      {boletas &&
        boletas.map((b) => (
          <div key={b.id} className="card shadow-sm mb-3">
            <div className="card-header d-flex flex-wrap justify-content-between gap-2">
              <span className="fw-bold">Boleta N° {b.id}</span>
              <span>{formatearFecha(b.fecha)}</span>
              <span className="badge bg-secondary align-self-center">{b.estado}</span>
            </div>
            <ul className="list-group list-group-flush">
              {b.detalles.map((d) => (
                <li key={d.idProducto} className="list-group-item d-flex justify-content-between">
                  <span>{d.cantidad} x {d.nombreProducto}</span>
                  <span>{formatearPrecio(d.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="card-footer text-end fw-bold">Total: {formatearPrecio(b.total)}</div>
          </div>
        ))}
    </>
  )
}

export default MisCompras
