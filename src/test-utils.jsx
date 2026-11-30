import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { CarritoProvider } from './context/CarritoProvider'

// Dibuja un componente con todo lo que necesita en la app real:
// rutas (MemoryRouter), sesión (AuthProvider) y carrito (CarritoProvider).
export function renderConProviders(ui, { ruta = '/', estado } = {}) {
  return render(
    <MemoryRouter initialEntries={[estado ? { pathname: ruta, state: estado } : ruta]}>
      <AuthProvider>
        <CarritoProvider>{ui}</CarritoProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

// Productos de ejemplo con la forma que entrega el backend
export const MANZANAS = { id: 'FR001', nombre: 'Manzanas Fuji', precio: 1200, imagen: '/img/manzanas-fuji.jpg' }
export const NARANJAS = { id: 'FR002', nombre: 'Naranjas Valencia', precio: 1000, imagen: '/img/naranjas-valencia.jpg' }
export const LECHE = { id: 'PL001', nombre: 'Leche Entera', precio: null, imagen: '/img/leche-entera.jpg' }

// Espera hasta que la condición sea verdadera (o se acaba el tiempo).
// En Jasmine un expect() fallido no lanza error, por eso aquí se usa una función
// que devuelve true/false y el expect se hace después.
export async function esperarQue(condicion, ms = 1500) {
  const fin = Date.now() + ms
  while (!condicion() && Date.now() < fin) {
    await new Promise((listo) => setTimeout(listo, 20))
  }
}
