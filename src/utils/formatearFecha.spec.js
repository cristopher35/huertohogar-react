import { formatearFecha } from './formatearFecha'

describe('formatearFecha', () => {
  it('convierte la fecha ISO del backend a formato chileno con hora', () => {
    expect(formatearFecha('2026-11-29T22:15:03.123')).toBe('29-11-2026 22:15')
  })

  it('una fecha sin hora muestra solo el día', () => {
    expect(formatearFecha('2026-01-05')).toBe('05-01-2026')
  })

  it('un valor vacío devuelve texto vacío', () => {
    expect(formatearFecha(null)).toBe('')
    expect(formatearFecha('')).toBe('')
  })

  it('un texto que no es fecha se devuelve tal cual', () => {
    expect(formatearFecha('hoy')).toBe('hoy')
  })
})
