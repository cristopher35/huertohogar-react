# HuertoHogar – Frontend (React + Vite)

Tienda online de HuertoHogar (DSY1104 – Desarrollo Fullstack II, EP3).
Este frontend consume la API REST del backend **huertohogar-backend** (Spring Boot + Oracle Cloud)
con autenticación **JWT** y permisos por rol.

## Enlaces
- **Sitio publicado (GitHub Pages):** https://cristopher35.github.io/huertohogar-react/
- **Repositorio frontend:** https://github.com/cristopher35/huertohogar-react
- **Repositorio backend:** https://github.com/Lalito777/huertohogar-backend

> GitHub Pages publica solo la interfaz estática. Para iniciar sesión, comprar y usar el panel
> se necesita el backend corriendo (ver "Ejecutar").

## Requisitos
- Node.js 20 o superior
- Backend corriendo en `http://localhost:8080` (ver repositorio `huertohogar-backend`)

## Ejecutar
```bash
npm install
npm run dev        # http://localhost:5173/huertohogar-react/
```
El frontend llama a `/api` y Vite reenvía esas peticiones a `http://localhost:8080` (cambia el destino con la variable `BACKEND_URL`, o define `VITE_API_URL` en `.env.local` para llamar directo al backend).

## Publicar en GitHub Pages
```bash
npm run deploy     # compila (predeploy) y publica dist/ con gh-pages
```
La ruta base `/huertohogar-react/` está en `vite.config.js`; las imágenes y el router la toman de
`src/utils/rutaBase.js`.

## Pruebas
```bash
npm test               # Karma + Jasmine (jsdom)
npm run test:coverage  # informe en coverage/
```
Las pruebas usan un backend falso (`src/test-api.js`) que imita las rutas y códigos HTTP reales,
así no necesitan el servidor encendido.

## Usuarios de prueba
| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@duoc.cl | admin123 |
| Vendedor | vendedor@duoc.cl | vend1234 |
| Cliente | cliente@gmail.com | cliente1 |

## Integración con el backend
| Pantalla | Endpoint |
|---|---|
| Inicio / Catálogo / Detalle | `GET /api/v1/productos`, `GET /api/v1/productos/{id}`, `GET /api/v1/categorias` |
| Login | `POST /api/v1/auth/login` → access token + refresh token |
| Recarga de página | `GET /api/v1/auth/me` (valida el token) y `POST /api/v1/auth/refresh` si venció |
| Registro | `POST /api/v1/auth/registro` |
| Carrito → Confirmar compra | `POST /api/v1/boletas` |
| Mis compras | `GET /api/v1/boletas/mis-boletas` |
| Panel: productos | `GET/POST/PUT/DELETE /api/v1/productos` |
| Panel: órdenes | `GET /api/v1/boletas`, `GET /api/v1/boletas/{id}`, `PUT /api/v1/boletas/{id}/estado` |
| Panel: usuarios | `GET/POST/PUT/DELETE /api/v1/usuarios` |

### Sesión
- `src/services/api.js` es el único cliente HTTP: agrega `Authorization: Bearer <token>`,
  renueva el access token con el refresh token cuando vence (o cuando el backend responde 401)
  y, si no se puede renovar, cierra la sesión en toda la app.
- La sesión se guarda en `localStorage`, así que sobrevive a una recarga de página; al iniciar,
  `AuthProvider` la confirma con `GET /auth/me` y actualiza el rol si cambió.
- La contraseña nunca se guarda en el navegador.

### Restricciones por rol
- **Administrador:** todo el panel (productos, órdenes, usuarios) y cambio de estado de órdenes.
- **Vendedor:** solo ve lista y detalle de productos y de órdenes; no ve botones de crear,
  editar ni eliminar, ni el menú Usuarios (y las rutas lo devuelven a la tienda).
- **Cliente:** solo la tienda, el carrito y sus compras.

La seguridad real la aplica el backend (Spring Security + JWT); el frontend solo oculta
lo que el usuario no puede usar.
