import { useCallback, useEffect, useRef, useState } from 'react'

// Hook para cargar datos del backend al mostrar una pantalla.
// Devuelve { datos, cargando, error, recargar }.
// - cargar: función async que pide los datos (ej: () => obtenerProductos())
// - dependencias: valores que, al cambiar, obligan a cargar de nuevo (ej: [id])
export function useCargar(cargar, dependencias = []) {
  const [version, setVersion] = useState(0)
  const clave = JSON.stringify([...dependencias, version])
  const [resultado, setResultado] = useState({ clave: null, datos: null, error: '' })

  // Siempre se usa la versión más reciente de la función "cargar"
  const cargarRef = useRef(cargar)
  useEffect(() => {
    cargarRef.current = cargar
  })

  useEffect(() => {
    let activo = true
    Promise.resolve()
      .then(() => cargarRef.current())
      .then((datos) => activo && setResultado({ clave, datos, error: '' }))
      .catch((e) => activo && setResultado({ clave, datos: null, error: e.message }))
    // Si la pantalla se cierra antes de que responda el backend, se ignora la respuesta
    return () => {
      activo = false
    }
  }, [clave])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const cargando = resultado.clave !== clave

  return { datos: resultado.datos, cargando, error: cargando ? '' : resultado.error, recargar }
}
