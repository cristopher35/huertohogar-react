import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { validarLogin } from '../utils/validaciones'

function Login() {
  const [datos, setDatos] = useState({ email: '', password: '' })
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [enviando, setEnviando] = useState(false)
  const { ingresar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const manejarCambio = (e) => {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  const manejarEnvio = async (e) => {
    e.preventDefault()
    setErrorServidor('')

    const erroresValidacion = validarLogin(datos)
    setErrores(erroresValidacion)
    if (Object.keys(erroresValidacion).length > 0) return

    setEnviando(true)
    try {
      // POST /api/v1/auth/login -> el backend responde con el JWT
      const nueva = await ingresar(datos.email.trim(), datos.password)
      if (!nueva) {
        setErrores({ password: 'Correo o contraseña incorrectos.' })
        return
      }
      // Si venía desde el carrito vuelve ahí; si no, según su rol
      const desde = location.state && location.state.desde
      if (desde) navigate(desde)
      else navigate(nueva.tipo === 'Cliente' ? '/' : '/admin')
    } catch (error) {
      setErrorServidor(error.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-8 col-lg-5">
        <h1 className="h3 mb-3">Ingresar</h1>

        {errorServidor && <div className="alert alert-danger">{errorServidor}</div>}

        <form onSubmit={manejarEnvio} noValidate>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Correo</label>
            <input
              id="email"
              name="email"
              type="email"
              className={`form-control ${errores.email ? 'is-invalid' : ''}`}
              value={datos.email}
              onChange={manejarCambio}
            />
            {errores.email && <div className="invalid-feedback">{errores.email}</div>}
          </div>

          <div className="mb-3">
            <label htmlFor="password" className="form-label">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              className={`form-control ${errores.password ? 'is-invalid' : ''}`}
              value={datos.password}
              onChange={manejarCambio}
            />
            {errores.password && <div className="invalid-feedback">{errores.password}</div>}
          </div>

          <button type="submit" className="btn btn-success w-100" disabled={enviando}>
            {enviando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
        <p className="mt-3 text-center">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </div>
    </div>
  )
}

export default Login