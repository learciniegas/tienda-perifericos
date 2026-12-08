/**
 * Entrada del cliente: monta React dentro del elemento #root definido en index.html.
 * Importa los estilos globales y la aplicación, que organiza rutas y proveedores de estado.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Aplicacion from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Aplicacion />
  </StrictMode>,
)
