import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Props: roles (lista de roles que pueden entrar)
function RutaProtegida({ roles }) {
  const { sesion } = useAuth()
  const location = useLocation()

  // Sin sesión: al login (recordando a dónde quería ir)
  if (!sesion) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }
  // Con sesión pero sin el rol necesario: a la tienda (no tiene permiso)
  if (!roles.includes(sesion.tipo)) {
    return <Navigate to="/" replace />
  }

  // Con permiso: muestra las rutas hijas
  return <Outlet />
}

export default RutaProtegida