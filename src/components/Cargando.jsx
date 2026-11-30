// Indicador de carga y mensaje de error reutilizables
export function Cargando({ texto = 'Cargando...' }) {
  return (
    <div className="d-flex align-items-center gap-2 text-muted my-3" role="status">
      <div className="spinner-border spinner-border-sm text-success" aria-hidden="true"></div>
      <span>{texto}</span>
    </div>
  )
}

export function MensajeError({ mensaje }) {
  if (!mensaje) return null
  return (
    <div className="alert alert-danger" role="alert">
      {mensaje}
    </div>
  )
}
