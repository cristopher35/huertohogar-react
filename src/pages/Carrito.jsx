import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCarrito } from '../context/CarritoContext'
import { useAuth } from '../context/AuthContext'
import { crearBoleta } from '../services/boletasService'
import { formatearPrecio } from '../utils/formatearPrecio'

function Carrito() {
  const { items, total, cambiarCantidad, quitar, vaciar } = useCarrito()
  const { sesion } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [boleta, setBoleta] = useState(null)

  // Confirmar compra: POST /api/v1/boletas con el token del usuario.
  // El backend valida stock, calcula el total y descuenta el inventario.
  const confirmarCompra = async () => {
    setError('')
    setEnviando(true)
    try {
      const nueva = await crearBoleta(items)
      setBoleta(nueva)
      vaciar()
    } catch (e) {
      setError(e.message)
    } finally {
      setEnviando(false)
    }
  }

  if (boleta) {
    return (
      <>
        <h1 className="h3 mb-3">¡Compra realizada!</h1>
        <div className="alert alert-success">
          Tu boleta N° {boleta.id} por {formatearPrecio(boleta.total)} fue registrada.
        </div>
        <Link to="/mis-compras" className="btn btn-success me-2">Ver mis compras</Link>
        <Link to="/catalogo" className="btn btn-outline-secondary">Seguir comprando</Link>
      </>
    )
  }

  if (items.length === 0) {
    return (
      <>
        <h1 className="h3 mb-3">Carrito de compras</h1>
        <p className="text-muted">Tu carrito está vacío.</p>
        <Link to="/catalogo" className="btn btn-success">Ir al catálogo</Link>
      </>
    )
  }

  return (
    <>
      <h1 className="h3 mb-3">Carrito de compras</h1>

      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio</th>
              <th style={{ width: '110px' }}>Cantidad</th>
              <th>Subtotal</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const precio = item.precio || 0
              return (
                <tr key={item.id}>
                  <td>{item.nombre}</td>
                  <td>{formatearPrecio(precio)}</td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      value={item.cantidad}
                      onChange={(e) => cambiarCantidad(item.id, Number(e.target.value))}
                    />
                  </td>
                  <td>{formatearPrecio(precio * item.cantidad)}</td>
                  <td>
                    <button className="btn btn-outline-danger btn-sm" onClick={() => quitar(item.id)}>
                      Quitar
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <button className="btn btn-outline-secondary" onClick={vaciar}>Vaciar carrito</button>
        <div className="d-flex flex-wrap align-items-center gap-3">
          <h2 className="h4 mb-0">Total: {formatearPrecio(total)}</h2>
          {sesion ? (
            <button className="btn btn-success" onClick={confirmarCompra} disabled={enviando}>
              {enviando ? 'Procesando...' : 'Confirmar compra'}
            </button>
          ) : (
            <Link to="/login" state={{ desde: '/carrito' }} className="btn btn-success">
              Inicia sesión para comprar
            </Link>
          )}
        </div>
      </div>
    </>
  )
}

export default Carrito
