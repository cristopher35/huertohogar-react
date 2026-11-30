// Convierte "2026-11-29T22:15:03" en "29-11-2026 22:15"
export function formatearFecha(fechaIso) {
  if (!fechaIso) return ''
  const [fecha, hora = ''] = String(fechaIso).split('T')
  const [anio, mes, dia] = fecha.split('-')
  if (!anio || !mes || !dia) return String(fechaIso)
  return `${dia}-${mes}-${anio}${hora ? ' ' + hora.slice(0, 5) : ''}`
}
