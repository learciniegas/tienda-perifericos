/**
 * Proveedor global del carrito: centraliza artículos, totales, avisos y acciones.
 * App.jsx lo coloca dentro de la autenticación; páginas y tarjetas leen el estado con useCarrito.js.
 * Guarda carritos de invitados en localStorage y carritos autenticados en Core,
 * verificando el inventario real en TX antes de permitir compras. children es el contenido
 * de React que el proveedor envuelve; useCallback estabiliza acciones compartidas.
 */

import { useState, useCallback, useMemo, useEffect } from 'react'
import { CarritoModelo } from '../modelo/carritoModelo'
import { obtenerConfiguracionTienda } from '../modelo/catalogoModelo'
import { useAutenticacion } from './useAuth'
import { ContextoCarrito } from './contextos'

export function ProveedorCarrito({ children }) {
  const { usuario } = useAutenticacion()
  const [articulos, setArticulos] = useState([])
  const [configuracion, setConfiguracion] = useState(null)
  const [avisosInventario, setAvisosInventario] = useState([])
  const [cargando, setCargando] = useState(true)
  const [mensajeAccesible, setMensajeAccesible] = useState('')
  const [notificacionVisual, setNotificacionVisual] = useState(null)

  // Sin dependencias, este efecto carga IVA y envío al montar. La limpieza evita guardar
  // la respuesta si el proveedor se desmonta antes de terminar la consulta.
  useEffect(() => {
    let activo = true
    obtenerConfiguracionTienda()
      .then((cfg) => {
        if (!activo) return
        setConfiguracion(cfg)
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])

  /**
   * Carga el origen adecuado según usuario: fusiona el carrito de invitado al iniciar sesión
   * y contrasta sus artículos con productos e inventario. No recibe argumentos;
   * actualiza el estado compartido y comunica errores mediante avisos de interfaz.
   */
  // useCallback mantiene estable la función mientras usuario no cambie; así el efecto de abajo
  // no vuelve a ejecutarse solo porque el proveedor renderizó por otra actualización.
  const sincronizarCarrito = useCallback(async () => {
    setCargando(true)
    try {
      if (usuario?.autenticado && usuario?.id) {
        // 1. Si existen artículos locales previos (de cuando navegaba como invitado), fusionar en servidor
        const itemsLocales = CarritoModelo.obtenerItemsLocales()
        if (itemsLocales.length > 0) {
          try {
            await CarritoModelo.fusionarCarritoEnServidor(itemsLocales)
          } catch (errFusion) {
            console.warn('No se pudo fusionar el carrito local:', errFusion)
          }
        }

        // 2. Cargar items remotos persistidos en ecommerce-core.items_carrito
        const itemsRemotos = await CarritoModelo.obtenerItemsRemotos(usuario.id)
        const { articulos: enriquecidos, avisos } = await CarritoModelo.sincronizarYEnriquecer(
          itemsRemotos,
          usuario.id
        )
        setArticulos(enriquecidos)
        if (avisos.length > 0) {
          setAvisosInventario(avisos)
          setMensajeAccesible(avisos[0])
        } else {
          setAvisosInventario([])
        }
      } else {
        // Invitado: leer de localStorage únicamente [{ producto_id, cantidad, seleccionado }]
        const itemsLocales = CarritoModelo.obtenerItemsLocales()
        const { articulos: enriquecidos, avisos, itemsAjustados } =
          await CarritoModelo.sincronizarYEnriquecer(itemsLocales)

        // Si se descartaron productos inactivos o se ajustó stock, guardar el estado limpio
        CarritoModelo.guardarItemsLocales(itemsAjustados)
        setArticulos(enriquecidos)
        if (avisos.length > 0) {
          setAvisosInventario(avisos)
          setMensajeAccesible(avisos[0])
        } else {
          setAvisosInventario([])
        }
      }
    } catch (error) {
      console.error('Error sincronizando carrito:', error)
      setMensajeAccesible('Hubo un problema sincronizando tu carrito con la base de datos.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    let activo = true
    queueMicrotask(() => {
      if (activo) {
        sincronizarCarrito()
      }
    })
    return () => {
      activo = false
    }
  }, [sincronizarCarrito])

  const limpiarMensaje = useCallback(() => {
    setMensajeAccesible('')
    setNotificacionVisual(null)
  }, [])

  const limpiarAvisosInventario = useCallback(() => {
    setAvisosInventario([])
  }, [])

  /**
   * Añade un producto, validando stock tanto para invitados como para usuarios registrados.
   * Recibe producto y cantidad; devuelve { ok } o { ok, error } para que la tarjeta
   * pueda mostrar el resultado sin duplicar la lógica de persistencia.
   */
  const agregarAlCarrito = useCallback(
    async (producto, cantidad = 1) => {
      try {
        if (!producto || !producto.id) {
          throw new Error('Producto no válido.')
        }

        const cantidadValida = Number(cantidad)
        if (!Number.isInteger(cantidadValida) || cantidadValida <= 0) {
          throw new Error('La cantidad debe ser un número entero mayor a cero.')
        }

        if (usuario?.autenticado && usuario?.id) {
          await CarritoModelo.agregarArticuloBD(usuario.id, producto.id, cantidadValida)
          // Recargar carrito enriquecido desde la BD
          const itemsRemotos = await CarritoModelo.obtenerItemsRemotos(usuario.id)
          const { articulos: nuevos } = await CarritoModelo.sincronizarYEnriquecer(
            itemsRemotos,
            usuario.id
          )
          setArticulos(nuevos)

          const totalArticulos = nuevos.reduce((acc, art) => acc + art.cantidad, 0)
          const texto = `Se agregó "${producto.nombre}" al carrito. Total de artículos: ${totalArticulos}.`
          setMensajeAccesible(texto)
          setNotificacionVisual({
            producto: producto.nombre,
            imagen: producto.imagen_url,
            precio: producto.precio,
            totalArticulos
          })
        } else {
          // Invitado: validar stock real en almacén de TX sin asumir cantidades inventadas
          const stock = await CarritoModelo.obtenerStockProducto(producto.id)

          const itemsLocales = CarritoModelo.obtenerItemsLocales()
          const idx = itemsLocales.findIndex(i => i.producto_id === producto.id)
          const cantidadActual = idx >= 0 ? itemsLocales[idx].cantidad : 0
          const nuevaCantidad = cantidadActual + cantidadValida

          if (nuevaCantidad > stock) {
            throw new Error(
              `Solo hay ${stock} unidad(es) disponible(s) en inventario. Ya tienes ${cantidadActual} en tu carrito.`
            )
          }

          if (idx >= 0) {
            itemsLocales[idx].cantidad = nuevaCantidad
            itemsLocales[idx].seleccionado = true
          } else {
            itemsLocales.push({
              producto_id: producto.id,
              cantidad: cantidadValida,
              seleccionado: true
            })
          }

          const { articulos: nuevos, itemsAjustados, avisos } =
            await CarritoModelo.sincronizarYEnriquecer(itemsLocales)
          CarritoModelo.guardarItemsLocales(itemsAjustados)
          setArticulos(nuevos)
          if (avisos.length > 0) setAvisosInventario(avisos)

          const totalArticulos = nuevos.reduce((acc, art) => acc + art.cantidad, 0)
          const texto = `Se agregó "${producto.nombre}" al carrito. Total de artículos: ${totalArticulos}.`
          setMensajeAccesible(texto)
          setNotificacionVisual({
            producto: producto.nombre,
            imagen: producto.imagen_url,
            precio: producto.precio,
            totalArticulos
          })
        }

        setTimeout(() => {
          setNotificacionVisual(null)
        }, 4500)

        return { ok: true }
      } catch (err) {
        console.error('Error al agregar al carrito:', err)
        const errorMsg = err.message || 'No se pudo agregar el producto al carrito.'
        setMensajeAccesible(errorMsg)
        return { ok: false, error: errorMsg }
      }
    },
    [usuario]
  )

  /** Elimina un producto del origen persistente correspondiente y actualiza la lista visible. */
  const eliminarDelCarrito = useCallback(
    async (productoId, nombreProducto = 'Producto') => {
      try {
        if (usuario?.autenticado && usuario?.id) {
          await CarritoModelo.eliminarArticuloBD(usuario.id, productoId)
        } else {
          const itemsLocales = CarritoModelo.obtenerItemsLocales().filter(
            i => i.producto_id !== productoId
          )
          CarritoModelo.guardarItemsLocales(itemsLocales)
        }

        setArticulos(prev => {
          const restantes = prev.filter(art => art.id !== productoId)
          const totalArticulos = restantes.reduce((acc, art) => acc + art.cantidad, 0)
          setMensajeAccesible(
            `Se eliminó "${nombreProducto}" del carrito. Artículos restantes: ${totalArticulos}.`
          )
          return restantes
        })
      } catch (err) {
        console.error('Error al eliminar artículo del carrito:', err)
        setMensajeAccesible('No fue posible eliminar el producto en la base de datos.')
      }
    },
    [usuario]
  )

  /** Cambia la cantidad; una cantidad cero o menor delega en la acción de eliminación. */
  const actualizarCantidad = useCallback(
    async (productoId, cantidad) => {
      const cantidadNum = Number(cantidad)
      if (!Number.isFinite(cantidadNum)) {
        setMensajeAccesible('La cantidad ingresada no es válida.')
        return
      }
      if (cantidadNum <= 0) {
        return eliminarDelCarrito(productoId)
      }
      if (!Number.isInteger(cantidadNum)) {
        setMensajeAccesible('La cantidad debe ser un número entero mayor a cero.')
        return
      }

      try {
        if (usuario?.autenticado && usuario?.id) {
          const cantFinal = await CarritoModelo.actualizarCantidadBD(
            usuario.id,
            productoId,
            cantidadNum
          )
          setArticulos(prev =>
            prev.map(art => (art.id === productoId ? { ...art, cantidad: cantFinal } : art))
          )
        } else {
          // Validar stock real en almacén de TX para invitados
          const stock = await CarritoModelo.obtenerStockProducto(productoId)
          if (cantidadNum > stock) {
            throw new Error(`Solo hay ${stock} unidad(es) disponible(s) en inventario.`)
          }

          const itemsLocales = CarritoModelo.obtenerItemsLocales().map(i => {
            if (i.producto_id === productoId) {
              return { ...i, cantidad: cantidadNum }
            }
            return i
          })
          const { articulos: nuevos, itemsAjustados, avisos } =
            await CarritoModelo.sincronizarYEnriquecer(itemsLocales)
          CarritoModelo.guardarItemsLocales(itemsAjustados)
          setArticulos(nuevos)
          if (avisos.length > 0) setAvisosInventario(avisos)
        }
      } catch (err) {
        console.error('Error al actualizar cantidad:', err)
        setMensajeAccesible(err.message || 'No fue posible actualizar la cantidad.')
      }
    },
    [usuario, eliminarDelCarrito]
  )

  /** Cambia si un artículo disponible se incluirá en el checkout. */
  const alternarSeleccion = useCallback(
    async (productoId) => {
      const actual = articulos.find(a => a.id === productoId)
      if (!actual || actual.agotado || actual.stock_disponible <= 0) return

      const nuevoEstado = !actual.seleccionado
      try {
        if (usuario?.autenticado && usuario?.id) {
          await CarritoModelo.alternarSeleccionBD(usuario.id, productoId, nuevoEstado)
        } else {
          const itemsLocales = CarritoModelo.obtenerItemsLocales().map(i => {
            if (i.producto_id === productoId) {
              return { ...i, seleccionado: nuevoEstado }
            }
            return i
          })
          CarritoModelo.guardarItemsLocales(itemsLocales)
        }

        setArticulos(prev =>
          prev.map(art => (art.id === productoId ? { ...art, seleccionado: nuevoEstado } : art))
        )
      } catch (err) {
        console.error('Error al alternar selección:', err)
        setMensajeAccesible('No fue posible actualizar la selección en la base de datos.')
      }
    },
    [articulos, usuario]
  )

  /** Actualiza la selección de todos los artículos que todavía tienen stock. */
  const seleccionarTodos = useCallback(
    async (seleccionados = true) => {
      const comprables = articulos.filter(a => !a.agotado && a.stock_disponible > 0)
      const idsValidos = comprables.map(a => a.id)

      try {
        if (usuario?.autenticado && usuario?.id) {
          await CarritoModelo.seleccionarTodosBD(usuario.id, Boolean(seleccionados), idsValidos)
        } else {
          const itemsLocales = CarritoModelo.obtenerItemsLocales().map(i => {
            const art = articulos.find(a => a.id === i.producto_id)
            if (art && !art.agotado && art.stock_disponible > 0) {
              return { ...i, seleccionado: Boolean(seleccionados) }
            }
            return i
          })
          CarritoModelo.guardarItemsLocales(itemsLocales)
        }

        setArticulos(prev =>
          prev.map(art =>
            !art.agotado && art.stock_disponible > 0
              ? { ...art, seleccionado: Boolean(seleccionados) }
              : art
          )
        )
        setMensajeAccesible(
          seleccionados
            ? 'Todos los artículos disponibles han sido seleccionados.'
            : 'Se han deseleccionado todos los artículos.'
        )
      } catch (err) {
        console.error('Error al seleccionar todos:', err)
        setMensajeAccesible('No fue posible actualizar la selección en la base de datos.')
      }
    },
    [articulos, usuario]
  )

  /** Retira del carrito únicamente los artículos incluidos en la compra confirmada. */
  const eliminarArticulosComprados = useCallback(
    async (articulosComprados = []) => {
      const idsComprados = articulosComprados.map(a => a.id)
      try {
        if (usuario?.autenticado && usuario?.id) {
          await CarritoModelo.eliminarArticulosCompradosBD(usuario.id, idsComprados)
        } else {
          const restantes = CarritoModelo.obtenerItemsLocales().filter(
            i => !idsComprados.includes(i.producto_id)
          )
          CarritoModelo.guardarItemsLocales(restantes)
        }
        setArticulos(prev => prev.filter(art => !idsComprados.includes(art.id)))
        setMensajeAccesible('Se procesó la compra de los artículos seleccionados.')
      } catch (err) {
        console.error('Error eliminando artículos comprados:', err)
      }
    },
    [usuario]
  )

  /** Borra todos los artículos del carrito actual, local o remoto. */
  const vaciarCarrito = useCallback(async () => {
    try {
      if (usuario?.autenticado && usuario?.id) {
        await CarritoModelo.vaciarCarritoBD(usuario.id)
      } else {
        CarritoModelo.limpiarItemsLocales()
      }
      setArticulos([])
      setMensajeAccesible('El carrito ha sido vaciado.')
    } catch (err) {
      console.error('Error al vaciar carrito:', err)
      setMensajeAccesible('No se pudo vaciar el carrito en la base de datos.')
    }
  }, [usuario])

  // useMemo recalcula totales solo cuando cambian artículos o configuración de negocio.
  const totales = useMemo(() => {
    return CarritoModelo.calcularTotales(articulos, configuracion)
  }, [articulos, configuracion])

  const valorContexto = {
    articulos,
    configuracion,
    cargando,
    avisosInventario,
    limpiarAvisosInventario,
    articulosSeleccionados: totales.articulosSeleccionados,
    cantidadTotal: totales.cantidadTotal,
    cantidadSeleccionada: totales.cantidadSeleccionada,
    haySeleccionados: totales.haySeleccionados,
    todosSeleccionados: totales.todosSeleccionados,
    totales,
    mensajeAccesible,
    notificacionVisual,
    limpiarMensaje,
    agregarAlCarrito,
    eliminarDelCarrito,
    actualizarCantidad,
    alternarSeleccion,
    seleccionarTodos,
    eliminarArticulosComprados,
    vaciarCarrito,
    sincronizarCarrito
  }

  return (
    <ContextoCarrito.Provider value={valorContexto}>
      {children}
    </ContextoCarrito.Provider>
  )
}
