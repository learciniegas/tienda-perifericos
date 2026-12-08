/**
 * ARCHIVO PRINCIPAL DE APLICACIÓN: App.jsx
 * Enrutador principal, integración de contextos globales (MVS) y accesibilidad.
 */

import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ProveedorCarrito } from './controlador/CarritoContext'
import { ProveedorAutenticacion } from './controlador/AuthContext'
import { EnlaceSaltarContenido } from './vista/componentes/SkipLink'
import { AnunciadorAccesible } from './vista/componentes/LiveAnnouncer'
import { NotificacionCarrito } from './vista/componentes/Toast'
import { Encabezado } from './vista/componentes/Header'
import { PieDePagina } from './vista/componentes/Footer'
import { PaginaInicio } from './vista/paginas/LandingPage'
import './index.css'
import './App.css'

// Carga diferida (code splitting) por ruta para optimizar el bundle inicial (Estación 5)
const PaginaCatalogo = lazy(() =>
  import('./vista/paginas/CatalogoPage').then(m => ({ default: m.PaginaCatalogo }))
)
const PaginaProductoDetalle = lazy(() =>
  import('./vista/paginas/ProductoDetallePage').then(m => ({ default: m.PaginaProductoDetalle }))
)
const PaginaCarrito = lazy(() =>
  import('./vista/paginas/CarritoPage').then(m => ({ default: m.PaginaCarrito }))
)
const PaginaCheckout = lazy(() =>
  import('./vista/paginas/CheckoutPage').then(m => ({ default: m.PaginaCheckout }))
)
const PaginaLogin = lazy(() =>
  import('./vista/paginas/LoginPage').then(m => ({ default: m.PaginaLogin }))
)
const PaginaRestablecerContrasena = lazy(() =>
  import('./vista/paginas/RestablecerContrasenaPage').then(m => ({ default: m.PaginaRestablecerContrasena }))
)
const PaginaSeguimiento = lazy(() =>
  import('./vista/paginas/SeguimientoPage').then(m => ({ default: m.PaginaSeguimiento }))
)
const PaginaPreguntasFrecuentes = lazy(() =>
  import('./vista/paginas/FaqPage').then(m => ({ default: m.PaginaPreguntasFrecuentes }))
)
const PaginaContacto = lazy(() =>
  import('./vista/paginas/ContactoPage').then(m => ({ default: m.PaginaContacto }))
)
const PaginaCuenta = lazy(() =>
  import('./vista/paginas/CuentaPage').then(m => ({ default: m.PaginaCuenta }))
)
const PaginaNoEncontrada = lazy(() =>
  import('./vista/paginas/NoEncontradaPage').then(m => ({ default: m.PaginaNoEncontrada }))
)

/**
 * Raíz visual: BrowserRouter interpreta la URL y Routes elige la página correspondiente.
 * Los proveedores envuelven todas las rutas para compartir autenticación y carrito.
 */
export default function Aplicacion() {
  return (
    <BrowserRouter>
      <ProveedorAutenticacion>
        <ProveedorCarrito>
          {/* Elementos globales de accesibilidad */}
          <EnlaceSaltarContenido />
          <AnunciadorAccesible />
          <NotificacionCarrito />

          <div className="app-shell">
            {/* Encabezado común a todas las páginas */}
            <Encabezado />

            {/* Contenido principal con identificador para salto de teclado */}
            <main id="main-content" className="main-content-area" tabIndex="-1">
              <Suspense
                fallback={
                  <div className="loading-state" role="status" aria-live="polite">
                    <div className="spinner" aria-hidden="true" />
                    <p>Cargando sección...</p>
                  </div>
                }
              >
                <Routes>
                  <Route path="/" element={<PaginaInicio />} />
                  <Route path="/catalogo" element={<PaginaCatalogo />} />
                  <Route path="/producto/:id" element={<PaginaProductoDetalle />} />
                  <Route path="/carrito" element={<PaginaCarrito />} />
                  <Route path="/checkout" element={<PaginaCheckout />} />
                  <Route path="/login" element={<PaginaLogin />} />
                  <Route path="/registro" element={<PaginaLogin modoInicial="registro" />} />
                  <Route path="/restablecer-contrasena" element={<PaginaRestablecerContrasena />} />
                  <Route path="/seguimiento" element={<PaginaSeguimiento />} />
                  <Route path="/faq" element={<PaginaPreguntasFrecuentes />} />
                  <Route path="/contacto" element={<PaginaContacto />} />
                  <Route path="/cuenta" element={<PaginaCuenta />} />
                  <Route path="*" element={<PaginaNoEncontrada />} />
                </Routes>
              </Suspense>
            </main>

            {/* Pie de página común a todas las páginas */}
            <PieDePagina />
          </div>
        </ProveedorCarrito>
      </ProveedorAutenticacion>
    </BrowserRouter>
  )
}
