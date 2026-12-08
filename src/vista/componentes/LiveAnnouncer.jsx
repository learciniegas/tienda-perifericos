/**
 * VISTA: anunciador accesible
 * Región accesible en vivo para notificar cambios dinámicos a lectores de pantalla.
 */

import { useCarrito } from '../../controlador/useCarrito'

/**
 * Publica mensajes del contexto del carrito en una región ARIA para lectores de pantalla.
 * App.jsx lo mantiene montado para anunciar cambios aunque no haya un toast visible.
 */
export function AnunciadorAccesible() {
  const { mensajeAccesible } = useCarrito()

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {mensajeAccesible}
    </div>
  )
}
