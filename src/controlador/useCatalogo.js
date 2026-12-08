/**
 * Hook personalizado que conecta una página con consultas, filtros y estado del catálogo.
 * Devuelve productos, categorías, carga, error y acciones; los cambios de estado
 * hacen que los componentes que lo usan se vuelvan a renderizar con datos actualizados.
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { obtenerProductos, obtenerCategorias, buscarProductosPorTexto } from '../modelo/catalogoModelo'

export function useCatalogo(filtrosIniciales = {}) {
  // useState conserva los datos entre renderizados y permite que React actualice la interfaz.
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  
  // useMemo fija el conjunto inicial una sola vez; la directiva siguiente conserva esa intención
  // aunque filtrosIniciales cambie por identidad al volver a renderizar el componente.
  const configuracionInicial = useMemo(() => ({
    categoria_id: null,
    precio_min: '',
    precio_max: '',
    solo_stock: false,
    orden: 'relevancia',
    ...filtrosIniciales
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])

  const [filtros, setFiltros] = useState(configuracionInicial)

  // Sin dependencias, este efecto carga categorías una vez; el cleanup evita actualizar
  // el estado de una página que ya salió de pantalla.
  useEffect(() => {
    let activo = true
    obtenerCategorias()
      .then(categoriasCargadas => {
        if (activo) setCategorias(categoriasCargadas)
      })
      .catch(err => {
        if (activo) console.error('Error cargando categorías:', err)
      })
    return () => { activo = false }
  }, [])

  // Las dependencias hacen que cada cambio de filtros ejecute otra consulta y ordenamiento.
  useEffect(() => {
    let activo = true

    const params = {
      categoria_id: filtros.categoria_id,
      precio_min: filtros.precio_min ? Number(filtros.precio_min) : null,
      precio_max: filtros.precio_max ? Number(filtros.precio_max) : null,
      limite: filtros.limite || null,
      solo_stock: filtros.solo_stock
    }

    obtenerProductos(params)
      .then(productosCargados => {
        if (!activo) return
        let resultado = [...productosCargados]

        if (filtros.solo_stock) {
          resultado = resultado.filter(p => p.en_stock)
        }

        if (filtros.orden === 'precio_asc') {
          resultado.sort((a, b) => a.precio - b.precio)
        } else if (filtros.orden === 'precio_desc') {
          resultado.sort((a, b) => b.precio - a.precio)
        } else if (filtros.orden === 'nombre_asc') {
          resultado.sort((a, b) => a.nombre.localeCompare(b.nombre))
        }

        setProductos(resultado)
        setCargando(false)
      })
      .catch(err => {
        if (!activo) return
        setError('Hubo un problema al cargar los periféricos: ' + err.message)
        setCargando(false)
      })

    return () => { activo = false }
  }, [filtros])

  /** Busca por texto, actualiza carga/error y reemplaza la lista mostrada. */
  // useCallback conserva la referencia de buscar para que los efectos que dependen de ella
  // no se repitan en cada render. El arreglo vacío indica que no depende de valores externos.
  const buscar = useCallback(async (termino) => {
    setCargando(true)
    setError(null)
    try {
      const productosEncontrados = await buscarProductosPorTexto(termino)
      setProductos(productosEncontrados)
    } catch (err) {
      setError('No se pudieron buscar los periféricos: ' + err.message)
    } finally {
      setCargando(false)
    }
  }, [])

  /** Fusiona solo los filtros enviados con los anteriores para permitir cambios parciales. */
  const actualizarFiltros = useCallback((nuevosFiltros) => {
    setCargando(true)
    setFiltros(prev => ({ ...prev, ...nuevosFiltros }))
  }, [])

  /** Vuelve al conjunto de filtros predeterminado del catálogo. */
  const resetearFiltros = useCallback(() => {
    setCargando(true)
    setFiltros({
      categoria_id: null,
      precio_min: '',
      precio_max: '',
      solo_stock: false,
      orden: 'relevancia'
    })
  }, [])

  return {
    productos,
    categorias,
    cargando,
    error,
    filtros,
    actualizarFiltros,
    resetearFiltros,
    buscar
  }
}
