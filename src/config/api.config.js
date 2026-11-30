// URL base del backend Spring Boot.
// Por defecto se usa "/api" (mismo origen): Vite reenvía esas peticiones al backend
// (ver vite.config.js). Para apuntar directo a otro servidor, define VITE_API_URL
// en un archivo .env.local (ej: VITE_API_URL=http://localhost:8080/api).
const urlDesdeEntorno =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_API_URL : undefined

export const API_URL = urlDesdeEntorno || '/api'
