import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function AdminInicio() {
  const { sesion } = useAuth()
  const esAdmin = sesion.tipo === 'Administrador'

  return (
    <>
      <h1 className="h3">¡Hola {sesion.nombre}!</h1>
      <p>
        {esAdmin
          ? 'Desde aquí puedes gestionar el catálogo de productos, las órdenes y los usuarios del sistema.'
          : 'Desde aquí puedes consultar el catálogo de productos y las órdenes de compra.'}
      </p>
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <Link to="/admin/productos" className="card text-decoration-none h-100 shadow-sm">
            <div className="card-body">
              <h2 className="h5 text-success">Productos</h2>
              <p className="mb-0 text-muted">{esAdmin ? 'Ver, crear, editar y eliminar.' : 'Ver lista y detalle.'}</p>
            </div>
          </Link>
        </div>
        <div className="col-12 col-md-4">
          <Link to="/admin/ordenes" className="card text-decoration-none h-100 shadow-sm">
            <div className="card-body">
              <h2 className="h5 text-success">Órdenes</h2>
              <p className="mb-0 text-muted">Boletas emitidas y su detalle.</p>
            </div>
          </Link>
        </div>
        {esAdmin && (
          <div className="col-12 col-md-4">
            <Link to="/admin/usuarios" className="card text-decoration-none h-100 shadow-sm">
              <div className="card-body">
                <h2 className="h5 text-success">Usuarios</h2>
                <p className="mb-0 text-muted">Administradores, vendedores y clientes.</p>
              </div>
            </Link>
          </div>
        )}
      </div>
    </>
  )
}

export default AdminInicio
