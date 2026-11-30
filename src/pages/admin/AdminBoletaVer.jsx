import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Cargando, MensajeError } from '../../components/Cargando'
import { obtenerBoleta, cambiarEstadoBoleta, ESTADOS_BOLETA } from '../../services/boletasService'
import { useCargar } from '../../hooks/useCargar'
import { formatearPrecio } from '../../utils/formatearPrecio'
import { formatearFecha } from '../../utils/formatearFecha'

// Detalle de una orden. Solo el Administrador puede cambiar su estado;
// el Vendedor la ve en modo lectura.
function AdminBoletaVer() {
  const { id } = useParams()
  const { sesion } = useAuth()
  const { datos, cargando, error } = useCargar(() => obtenerBoleta(id), [id])
  const [actualizada, setActualizada] = useState(null)
  const [estadoNuevo, setEstadoNuevo] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const esAdmin = sesion.tipo === 'Administrador'

  const boleta = actualizada || datos

  if (cargando) return <Cargando />
  if (error) return <MensajeError mensaje={error} />
  if (!boleta) {
    return (
      <>
        <h1 className="h3 mb-3">Orden no encontrada</h1>
        <Link to="/admin/ordenes" className="btn btn-success">Volver a órdenes</Link>
      </>
    )
  }

  const guardarEstado = async () => {
    setErrorAccion('')
    try {
      setActualizada(await cambiarEstadoBoleta(boleta.id, estadoNuevo))
      setEstadoNuevo('')
    } catch (e) {
      setErrorAccion(e.message)
    }
  }

  return (
    <>
      <h1 className="h3 mb-3">Orden N° {boleta.id}</h1>
      <dl className="row">
        <dt className="col-sm-3">Fecha</dt>
        <dd className="col-sm-9">{formatearFecha(boleta.fecha)}</dd>
        <dt className="col-sm-3">Cliente</dt>
        <dd className="col-sm-9">{boleta.cliente} ({boleta.correoCliente})</dd>
        <dt className="col-sm-3">Estado</dt>
        <dd className="col-sm-9"><span className="badge bg-secondary">{boleta.estado}</span></dd>
      </dl>

      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Código</th>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Precio unitario</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {boleta.detalles.map((d) => (
              <tr key={d.idProducto}>
                <td>{d.idProducto}</td>
                <td>{d.nombreProducto}</td>
                <td>{d.cantidad}</td>
                <td>{formatearPrecio(d.precioUnitario)}</td>
                <td>{formatearPrecio(d.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan="4" className="text-end">Total</th>
              <th>{formatearPrecio(boleta.total)}</th>
            </tr>
          </tfoot>
        </table>
      </div>

      <MensajeError mensaje={errorAccion} />

      {esAdmin && boleta.estado !== 'ANULADA' && (
        <div className="d-flex flex-wrap gap-2 mb-3" style={{ maxWidth: '420px' }}>
          <select
            className="form-select"
            aria-label="Nuevo estado"
            value={estadoNuevo}
            onChange={(e) => setEstadoNuevo(e.target.value)}
          >
            <option value="">-- Cambiar estado --</option>
            {ESTADOS_BOLETA.filter((e) => e !== boleta.estado).map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
          <button className="btn btn-success" disabled={!estadoNuevo} onClick={guardarEstado}>
            Guardar estado
          </button>
        </div>
      )}

      <Link to="/admin/ordenes" className="btn btn-outline-secondary">Volver</Link>
    </>
  )
}

export default AdminBoletaVer
