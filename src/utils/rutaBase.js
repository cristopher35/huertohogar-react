// Ruta base de la app (Vite la define con "base" en vite.config.js, ej: /huertohogar-react/).
// En las pruebas (Karma) import.meta.env no existe, por eso se usa "/" por defecto.
export const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/'

// Convierte "/img/miel.jpg" en "/huertohogar-react/img/miel.jpg" para que las imágenes
// de /public carguen tanto en local como en GitHub Pages.
export function rutaImagen(imagen) {
  if (!imagen) return ''
  if (/^https?:\/\//.test(imagen)) return imagen
  return `${BASE_URL}${imagen.replace(/^\//, '')}`
}

// basename para React Router (sin la barra final)
export const BASENAME = BASE_URL.replace(/\/$/, '')
