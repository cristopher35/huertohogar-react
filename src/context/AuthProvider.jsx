import { useEffect, useState } from 'react'
import { AuthContext } from './AuthContext'
import { iniciarSesion, cerrarSesion, sesionActual, verificarSesion } from '../services/authService'
import { EVENTO_SESION_EXPIRADA } from '../services/api'

export function AuthProvider({ children }) {
  // Al recargar la página la sesión se recupera desde localStorage (persistencia)
  const [sesion, setSesion] = useState(() => sesionActual())

  useEffect(() => {
    let activo = true
    // Luego se confirma con el backend que el token sigue siendo válido
    verificarSesion().then((confirmada) => {
      if (activo) setSesion(confirmada)
    })
    // Si en cualquier petición el token vence y no se puede renovar, se cierra la sesión
    const alExpirar = () => {
      cerrarSesion()
      setSesion(null)
    }
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar)
    return () => {
      activo = false
      window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar)
    }
  }, [])

  const valor = {
    sesion,
    // Devuelve la sesión si el login fue correcto, o null si no
    ingresar: async (correo, password) => {
      const nueva = await iniciarSesion(correo, password)
      if (nueva) setSesion(nueva)
      return nueva
    },
    salir: () => {
      cerrarSesion()
      setSesion(null)
    },
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
