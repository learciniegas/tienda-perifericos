/**
 * Define los canales de estado compartido de autenticación y carrito.
 * AuthContext.jsx y CarritoContext.jsx los proveen; los hooks useAuth.js y useCarrito.js los consumen.
 */
import { createContext } from 'react'

export const ContextoCarrito = createContext(null)
export const ContextoAutenticacion = createContext(null)
