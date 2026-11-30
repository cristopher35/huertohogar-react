import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Cargando, MensajeError } from '../../components/Cargando'
import { REGIONES, obtenerComunas } from '../../data/regiones'
import { actualizarUsuario, crearUsuario, obtenerUsuarioPorRun } from '../../services/usuariosService'
import { useCargar } from '../../hooks/useCargar'
import { validarUsuarioAdmin } from '../../utils/validaciones'

const FORMULARIO_VACIO = {
  run: '',
  nombre: '',
  apellidos: '',
  correo: '',
  password: '',
  password2: '',
  fechaNacimiento: '',
  tipo: '',
  region: '',
  comuna: '',
  direccion: '',
}

// La contraseña nunca llega desde el backend: en blanco significa "no cambiarla"
function usuarioADatos(u) {
  return {
    run: u.run,
    nombre: u.nombre,
    apellidos: u.apellidos,
    correo: u.correo,
    password: '',
    password2: '',
    fechaNacimiento: u.fechaNacimiento || '',
    tipo: u.tipo,
    region: u.region || '',
    comuna: u.comuna || '',
    direccion: u.direccion || '',
  }
}

function UsuarioForm() {
  // Si la ruta trae ":run" estamos editando; si no, creando
  const { run } = useParams()
  const esEdicion = Boolean(run)
  const { datos: usuarioExistente, cargando, error } = useCargar(
    () => (esEdicion ? obtenerUsuarioPorRun(run) : Promise.resolve(null)),
    [run]
  )

  if (cargando) return <Cargando />
  if (error) return <MensajeError mensaje={error} />

  if (esEdicion && !usuarioExistente) {
    return (
      <>
        <h1 className="h3 mb-3">Usuario no encontrado</h1>
        <Link to="/admin/usuarios" className="btn btn-success">Volver a usuarios</Link>
      </>
    )
  }

  return <FormularioUsuario key={run || 'nuevo'} run={run} usuarioExistente={usuarioExistente} />
}

// Formulario ya con los datos cargados desde el backend
function FormularioUsuario({ run, usuarioExistente }) {
  const esEdicion = Boolean(run)
  const { sesion } = useAuth()
  const navigate = useNavigate()
  const [datos, setDatos] = useState(() =>
    usuarioExistente ? usuarioADatos(usuarioExistente) : FORMULARIO_VACIO
  )
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Protección: el administrador no puede cambiarse su propio tipo
  const esCuentaPropia =
    esEdicion && usuarioExistente.correo.toLowerCase() === sesion.correo.toLowerCase()

  const manejarCambio = (e) => {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  // Select en cascada: al cambiar la región, la comuna se reinicia
  const manejarRegion = (e) => {
    setDatos({ ...datos, region: e.target.value, comuna: '' })
  }

  const manejarEnvio = async (e) => {
    e.preventDefault()
    setErrorServidor('')

    const erroresValidacion = validarUsuarioAdmin(datos, !esEdicion)
    setErrores(erroresValidacion)
    if (Object.keys(erroresValidacion).length > 0) return

    const runFinal = esEdicion ? run : datos.run.trim().replace(/[.-]/g, '').toUpperCase()
    const usuario = {
      run: runFinal,
      nombre: datos.nombre.trim(),
      apellidos: datos.apellidos.trim(),
      correo: datos.correo.trim(),
      password: datos.password, // vacío al editar = no cambiar
      fechaNacimiento: datos.fechaNacimiento,
      tipo: datos.tipo,
      region: datos.region,
      comuna: datos.comuna,
      direccion: datos.direccion.trim(),
    }

    setEnviando(true)
    try {
      if (esEdicion) await actualizarUsuario(run, usuario)
      else await crearUsuario(usuario)
      navigate('/admin/usuarios')
    } catch (error) {
      // RUN o correo repetidos se muestran junto al campo
      if (error.message.includes('RUN')) setErrores({ run: error.message })
      else if (error.message.toLowerCase().includes('correo')) setErrores({ correo: error.message })
      else setErrorServidor(error.message)
    } finally {
      setEnviando(false)
    }
  }

  // Función auxiliar para no repetir el bloque de cada campo
  const campo = (nombre, etiqueta, tipo = 'text', extra = {}) => (
    <div className="col-12 col-md-6">
      <label htmlFor={nombre} className="form-label">{etiqueta}</label>
      <input
        id={nombre}
        name={nombre}
        type={tipo}
        className={`form-control ${errores[nombre] ? 'is-invalid' : ''}`}
        value={datos[nombre]}
        onChange={manejarCambio}
        {...extra}
      />
      {errores[nombre] && <div className="invalid-feedback">{errores[nombre]}</div>}
    </div>
  )

  return (
    <>
      <h1 className="h3 mb-3">{esEdicion ? 'Editar usuario' : 'Nuevo usuario'}</h1>

      <MensajeError mensaje={errorServidor} />

      <form onSubmit={manejarEnvio} noValidate>
        <div className="row g-3">
          {campo('run', 'RUN (sin puntos ni guion)', 'text', { disabled: esEdicion })}
          {campo('nombre', 'Nombre')}
          {campo('apellidos', 'Apellidos')}
          {campo('correo', 'Correo', 'email')}
          {campo(
            'password',
            esEdicion ? 'Contraseña (en blanco para no cambiarla)' : 'Contraseña (4 a 10 caracteres)',
            'password'
          )}
          {campo('password2', 'Confirmar contraseña', 'password')}
          {campo('fechaNacimiento', 'Fecha de nacimiento (opcional)', 'date')}

          <div className="col-12 col-md-6">
            <label htmlFor="tipo" className="form-label">Tipo de usuario</label>
            <select
              id="tipo"
              name="tipo"
              className={`form-select ${errores.tipo ? 'is-invalid' : ''}`}
              value={datos.tipo}
              onChange={manejarCambio}
              disabled={esCuentaPropia}
            >
              <option value="">-- Seleccione --</option>
              <option value="Administrador">Administrador</option>
              <option value="Vendedor">Vendedor</option>
              <option value="Cliente">Cliente</option>
            </select>
            {esCuentaPropia && (
              <div className="form-text">No puedes cambiar el tipo de tu propia cuenta.</div>
            )}
            {errores.tipo && <div className="invalid-feedback">{errores.tipo}</div>}
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="region" className="form-label">Región (opcional)</label>
            <select id="region" name="region" className="form-select" value={datos.region} onChange={manejarRegion}>
              <option value="">-- Seleccione la región --</option>
              {Object.keys(REGIONES).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="comuna" className="form-label">Comuna (opcional)</label>
            <select
              id="comuna"
              name="comuna"
              className="form-select"
              value={datos.comuna}
              onChange={manejarCambio}
              disabled={datos.region === ''}
            >
              <option value="">-- Seleccione la comuna --</option>
              {obtenerComunas(datos.region).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="direccion" className="form-label">Dirección</label>
            <input
              id="direccion"
              name="direccion"
              type="text"
              className={`form-control ${errores.direccion ? 'is-invalid' : ''}`}
              value={datos.direccion}
              onChange={manejarCambio}
            />
            {errores.direccion && <div className="invalid-feedback">{errores.direccion}</div>}
          </div>

          <div className="col-12 d-flex gap-2">
            <button type="submit" className="btn btn-success" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Guardar usuario'}
            </button>
            <Link to="/admin/usuarios" className="btn btn-outline-secondary">Cancelar</Link>
          </div>
        </div>
      </form>
    </>
  )
}

export default UsuarioForm