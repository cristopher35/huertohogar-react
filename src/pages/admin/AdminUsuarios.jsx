import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Cargando, MensajeError } from '../../components/Cargando'
import { obtenerUsuarios, eliminarUsuario } from '../../services/usuariosService'
import { useCargar } from '../../hooks/useCargar'

function AdminUsuarios() {
  const { sesion } = useAuth()
  const { datos: usuarios, cargando, error, recargar } = useCargar(() => obtenerUsuarios())
  const [errorAccion, setErrorAccion] = useState('')

  const manejarEliminar = async (usuario) => {
    if (!window.confirm(`¿Eliminar a ${usuario.nombre} ${usuario.apellidos}?`)) return
    setErrorAccion('')
    try {
      await eliminarUsuario(usuario.run)
      recargar()
    } catch (e) {
      setErrorAccion(e.message)
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Usuarios</h1>
        <Link to="/admin/usuarios/nuevo" className="btn btn-success">Nuevo usuario</Link>
      </div>

      <MensajeError mensaje={error || errorAccion} />
      {cargando && !usuarios && <Cargando />}

      {usuarios && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>RUN</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Tipo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const esCuentaPropia = u.correo.toLowerCase() === sesion.correo.toLowerCase()
                return (
                  <tr key={u.run}>
                    <td>{u.run}</td>
                    <td>{u.nombre} {u.apellidos}</td>
                    <td>{u.correo}</td>
                    <td>{u.tipo}</td>
                    <td className="text-nowrap">
                      <Link to={`/admin/usuarios/${u.run}`} className="btn btn-outline-secondary btn-sm me-1">
                        Ver
                      </Link>
                      <Link to={`/admin/usuarios/${u.run}/editar`} className="btn btn-outline-success btn-sm me-1">
                        Editar
                      </Link>
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => manejarEliminar(u)}
                        disabled={esCuentaPropia}
                        title={esCuentaPropia ? 'No puedes eliminar tu propia cuenta' : ''}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default AdminUsuarios
