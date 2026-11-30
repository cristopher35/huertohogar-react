import { rutaImagen, BASE_URL, BASENAME } from './rutaBase'

describe('rutaBase', () => {
  it('en las pruebas la base es "/"', () => {
    expect(BASE_URL).toBe('/')
    expect(BASENAME).toBe('')
  })

  it('antepone la base a las imágenes locales', () => {
    expect(rutaImagen('/img/miel-organica.jpg')).toBe('/img/miel-organica.jpg')
    expect(rutaImagen('img/miel-organica.jpg')).toBe('/img/miel-organica.jpg')
  })

  it('no modifica las URLs absolutas', () => {
    expect(rutaImagen('https://cdn.ejemplo.cl/a.jpg')).toBe('https://cdn.ejemplo.cl/a.jpg')
  })

  it('sin imagen devuelve texto vacío', () => {
    expect(rutaImagen(null)).toBe('')
  })
})
