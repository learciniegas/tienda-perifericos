/**
 * Hook de acceso a la sesión y a sus acciones desde cualquier componente React.
 * Lee ContextoAutenticacion, que ProveedorAutenticacion publica en AuthContext.jsx.
 */
import { useContext } from 'react'
import { ContextoAutenticacion } from './contextos'

export function useAutenticacion() {
  // useContext conecta este componente con el proveedor más cercano en el árbol.
  const contexto = useContext(ContextoAutenticacion)
  if (!contexto) {
    throw new Error('useAutenticacion debe utilizarse dentro de un ProveedorAutenticacion')
  }
  return contexto
}
