// El carrito vive en el navegador (localStorage) hasta que el cliente confirma la compra.
// Cada ítem guarda una copia del nombre, precio e imagen para mostrarlo sin consultar
// al servidor; el precio real lo vuelve a calcular el backend al crear la boleta.
const CLAVE = 'huertohogar_carrito'

export function obtenerCarrito() {
  try {
    const datos = localStorage.getItem(CLAVE)
    return datos ? JSON.parse(datos) : []
  } catch {
    return []
  }
}

function guardarCarrito(items) {
  localStorage.setItem(CLAVE, JSON.stringify(items))
}

export function agregarAlCarrito(producto, cantidad) {
  const items = obtenerCarrito()
  const existente = items.find((i) => i.id === producto.id)
  if (existente) existente.cantidad += cantidad
  else
    items.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      cantidad,
    })
  guardarCarrito(items)
}

// Si la cantidad es 0 o menos, el producto se quita del carrito.
export function actualizarCantidad(idProducto, cantidad) {
  if (cantidad <= 0) {
    quitarDelCarrito(idProducto)
    return
  }
  const items = obtenerCarrito().map((i) => (i.id === idProducto ? { ...i, cantidad } : i))
  guardarCarrito(items)
}

export function quitarDelCarrito(idProducto) {
  guardarCarrito(obtenerCarrito().filter((i) => i.id !== idProducto))
}

export function vaciarCarrito() {
  guardarCarrito([])
}

export function totalUnidades() {
  return obtenerCarrito().reduce((total, i) => total + i.cantidad, 0)
}

export function totalPrecio() {
  return obtenerCarrito().reduce((total, i) => total + (i.precio || 0) * i.cantidad, 0)
}
