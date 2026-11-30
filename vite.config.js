import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// El frontend llama a "/api/..." en su mismo origen y Vite reenvía esas
// peticiones al backend Spring Boot. Así no hay problemas de CORS en desarrollo.
// Se puede cambiar el destino con la variable BACKEND_URL.
const backend = process.env.BACKEND_URL || 'http://localhost:8080'
const proxy = { '/api': { target: backend, changeOrigin: true } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
