import { Link } from 'react-router-dom'
import { Cargando, MensajeError } from '../../components/Cargando'
import { obtenerBoletas } from '../../services/boletasService'
import { useCargar } from '../../hooks/useCargar'
import { formatearPrecio } from '../../utils/formatearPrecio'
import { formatearFecha } from '../../utils/formatearFecha'

// Lista de órdenes (boletas): visible para Administrador y Vendedor
function AdminBoletas() {
  const { datos: boletas, cargando, error } = useCargar(() => obtenerBoletas())

  return (
    <>
      <h1 className="h3 mb-3">Órdenes</h1>
      <MensajeError mensaje={error} />
      {cargando && <Cargando />}
      {boletas && boletas.length === 0 && <p className="text-muted">Todavía no hay órdenes.</p>}
      {boletas && boletas.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>N°</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {boletas.map((b) => (
                <tr key={b.id}>
                  <td>{b.id}</td>
                  <td>{formatearFecha(b.fecha)}</td>
                  <td>{b.cliente}</td>
                  <td>{formatearPrecio(b.total)}</td>
                  <td><span className="badge bg-secondary">{b.estado}</span></td>
                  <td>
                    <Link to={`/admin/ordenes/${b.id}`} className="btn btn-outline-secondary btn-sm">Ver</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default AdminBoletas
