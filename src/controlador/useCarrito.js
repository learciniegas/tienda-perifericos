/**
 * Hook de acceso al carrito compartido desde páginas y componentes.
 * Lee ContextoCarrito, publicado por ProveedorCarrito en CarritoContext.jsx.
 */
import { useContext } from 'react'
import { ContextoCarrito } from './contextos'

export function useCarrito() {
  // useContext evita pasar el carrito como prop por cada nivel de componentes.
  const contexto = useContext(ContextoCarrito)
  if (!contexto) {
    throw new Error('useCarrito debe utilizarse dentro de un ProveedorCarrito')
  }
  return contexto
}
