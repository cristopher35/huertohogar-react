// URL base del backend Spring Boot. En desarrollo se puede cambiar con la
// variable VITE_API_URL en un archivo .env.local (ej: VITE_API_URL=http://localhost:8080/api)
const urlDesdeEntorno =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_API_URL : undefined

export const API_URL = urlDesdeEntorno || 'http://localhost:8080/api'
