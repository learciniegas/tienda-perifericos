/**
 * Hook que concentra el estado y las acciones del checkout para CheckoutPage.jsx.
 * Lee usuario y selección de carrito desde contextos; devuelve formularios controlados,
 * errores de validación, estado de proceso y la orden confirmada.
 */

import { useState, useEffect, useCallback } from 'react'
import { CheckoutModelo, SECTORES_QUITO } from '../modelo/checkoutModelo'
import {
  validarDireccionEnvio,
  validarDatosFiscales,
  validarAlgoritmoLuhn,
  detectarFranquiciaTarjeta,
  formatearNumeroTarjeta,
  formatearFechaExpiracion,
  validarFechaExpiracion,
  validarCvv
} from '../modelo/validadorModelo'
import { useCarrito } from './useCarrito'
import { useAutenticacion } from './useAuth'

export function useCheckout() {
  const { usuario } = useAutenticacion()
  const { articulosSeleccionados, totales, eliminarArticulosComprados } = useCarrito()

  // Estos valores controlan formularios; sus setters provocan el render actualizado.
  // Direcciones de entrega
  const [direcciones, setDirecciones] = useState([])
  const [direccionSeleccionadaId, setDireccionSeleccionadaId] = useState('')
  const [modoNuevaDireccion, setModoNuevaDireccion] = useState(false)
  const [guardandoDireccion, setGuardandoDireccion] = useState(false)
  const [formNuevaDireccion, setFormNuevaDireccion] = useState({
    alias: '',
    sector: SECTORES_QUITO[0],
    calle_principal: '',
    numeracion: '',
    referencia: '',
    es_predeterminada: false
  })
  const [erroresDireccion, setErroresDireccion] = useState({})

  // Datos de facturación y errores independientes de los de dirección.
  const [datosFiscales, setDatosFiscales] = useState([])
  const [fiscalSeleccionadoId, setFiscalSeleccionadoId] = useState('')
  const [modoNuevoFiscal, setModoNuevoFiscal] = useState(false)
  const [guardandoFiscal, setGuardandoFiscal] = useState(false)
  const [formNuevoFiscal, setFormNuevoFiscal] = useState({
    tipo: 'cedula',
    identificacion_fiscal: '',
    razon_social: '',
    direccion_fiscal: '',
    es_predeterminado: false
  })
  const [erroresFiscal, setErroresFiscal] = useState({})

  // El pago se mantiene en estado para validar y mostrar cambios; no se persiste aquí.
  const [datosTarjeta, setDatosTarjeta] = useState(() => ({
    numero: '',
    titular: (usuario?.nombre && usuario.nombre !== 'Invitado') ? usuario.nombre : '',
    expiracion: '',
    cvv: ''
  }))
  const [marcaTarjeta, setMarcaTarjeta] = useState('desconocida')
  const [erroresPago, setErroresPago] = useState({})

  // Indicadores visuales de carga, error y resultado del pedido.
  const [cargandoInicial, setCargandoInicial] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [errorTransaccion, setErrorTransaccion] = useState('')
  const [ordenConfirmada, setOrdenConfirmada] = useState(null)

  // Al cambiar usuario se cargan sus datos guardados; Promise.all solicita ambos grupos a la vez.
  useEffect(() => {
    let activo = true

    async function cargarDatosIniciales() {
      try {
        const [dirsCargadas, fiscCargados] = await Promise.all([
          CheckoutModelo.obtenerDirecciones(usuario),
          CheckoutModelo.obtenerDatosFiscales(usuario)
        ])

        if (!activo) return

        setDirecciones(dirsCargadas)
        if (dirsCargadas.length > 0) {
          const dirPred = dirsCargadas.find(d => d.es_predeterminada) || dirsCargadas[0]
          if (dirPred) {
            setDireccionSeleccionadaId(dirPred.id)
          }
          setModoNuevaDireccion(false)
        } else {
          setModoNuevaDireccion(true)
        }

        setDatosFiscales(fiscCargados)
        if (fiscCargados.length > 0) {
          const fiscPred = fiscCargados.find(f => f.es_predeterminado) || fiscCargados[0]
          if (fiscPred) {
            setFiscalSeleccionadoId(fiscPred.id)
          }
          setModoNuevoFiscal(false)
        } else {
          setModoNuevoFiscal(true)
        }
      } catch (err) {
        console.warn('Error cargando datos de checkout:', err)
      } finally {
        if (activo) setCargandoInicial(false)
      }
    }

    cargarDatosIniciales()

    return () => {
      activo = false
    }
  }, [usuario])

  /** Actualiza un campo controlado y borra el error asociado al campo editado. */
  // useCallback evita crear nuevas referencias en cada render para acciones entregadas a la página.
  const actualizarCampoNuevaDireccion = useCallback((campo, valor) => {
    setFormNuevaDireccion(prev => ({ ...prev, [campo]: valor }))
    setErroresDireccion(prev => ({ ...prev, [campo]: '' }))
  }, [])

  const guardarNuevaDireccion = useCallback(async (e) => {
    if (e) e.preventDefault()
    setErroresDireccion({})

    const validacion = validarDireccionEnvio(formNuevaDireccion)
    if (!validacion.esValida) {
      setErroresDireccion(validacion.errores)
      return false
    }

    setGuardandoDireccion(true)
    try {
      const actualizadas = await CheckoutModelo.guardarDireccion(formNuevaDireccion, usuario)
      setDirecciones(actualizadas)
      const seleccionada = formNuevaDireccion.es_predeterminada
        ? (actualizadas.find(d => d.es_predeterminada) || actualizadas[0])
        : (actualizadas[0] || null)

      if (seleccionada) {
        setDireccionSeleccionadaId(seleccionada.id)
      }
      setModoNuevaDireccion(false)
      setFormNuevaDireccion({
        alias: '',
        sector: SECTORES_QUITO[0],
        calle_principal: '',
        numeracion: '',
        referencia: '',
        es_predeterminada: false
      })
      return true
    } catch (err) {
      setErroresDireccion({ general: err.message || 'No se pudo guardar la dirección.' })
      return false
    } finally {
      setGuardandoDireccion(false)
    }
  }, [formNuevaDireccion, usuario])

  /** Actualiza un campo fiscal controlado y elimina su error anterior. */
  const actualizarCampoNuevoFiscal = useCallback((campo, valor) => {
    setFormNuevoFiscal(prev => ({ ...prev, [campo]: valor }))
    setErroresFiscal(prev => ({ ...prev, [campo]: '' }))
  }, [])

  const guardarNuevoDatoFiscal = useCallback(async (e) => {
    if (e) e.preventDefault()
    setErroresFiscal({})

    const validacion = validarDatosFiscales(formNuevoFiscal)
    if (!validacion.esValida) {
      setErroresFiscal(validacion.errores)
      return false
    }

    setGuardandoFiscal(true)
    try {
      const actualizados = await CheckoutModelo.guardarDatoFiscal(formNuevoFiscal, usuario)
      setDatosFiscales(actualizados)
      const seleccionado = formNuevoFiscal.es_predeterminado
        ? (actualizados.find(f => f.es_predeterminado) || actualizados[0])
        : (actualizados[0] || null)

      if (seleccionado) {
        setFiscalSeleccionadoId(seleccionado.id)
      }
      setModoNuevoFiscal(false)
      setFormNuevoFiscal({
        tipo: 'cedula',
        identificacion_fiscal: '',
        razon_social: '',
        direccion_fiscal: '',
        es_predeterminado: false
      })
      return true
    } catch (err) {
      setErroresFiscal({ general: err.message || 'No se pudieron guardar los datos fiscales.' })
      return false
    } finally {
      setGuardandoFiscal(false)
    }
  }, [formNuevoFiscal, usuario])

  /** Formatea el valor mientras se escribe y actualiza la marca cuando cambia el número. */
  const actualizarCampoTarjeta = useCallback((campo, valor) => {
    setErroresPago(prev => ({ ...prev, [campo]: '', general: '' }))

    if (campo === 'numero') {
      const formateado = formatearNumeroTarjeta(valor)
      setDatosTarjeta(prev => ({ ...prev, numero: formateado }))
      setMarcaTarjeta(detectarFranquiciaTarjeta(formateado))
      return
    }

    if (campo === 'expiracion') {
      const formateado = formatearFechaExpiracion(valor)
      setDatosTarjeta(prev => ({ ...prev, expiracion: formateado }))
      return
    }

    if (campo === 'cvv') {
      const soloNumeros = String(valor).replace(/\D/g, '').slice(0, 4)
      setDatosTarjeta(prev => ({ ...prev, cvv: soloNumeros }))
      return
    }

    setDatosTarjeta(prev => ({ ...prev, [campo]: valor }))
  }, [])

  /**
   * Valida carrito, dirección, factura y tarjeta antes de enviar el pedido al modelo.
   * Recibe el evento del formulario para evitar su envío tradicional y devuelve éxito o fallo.
   */
  const confirmarCompra = useCallback(async (e) => {
    if (e) e.preventDefault()
    setErrorTransaccion('')

    // 1. Validar que haya artículos seleccionados
    if (!articulosSeleccionados || articulosSeleccionados.length === 0) {
      setErrorTransaccion('No tienes ningún artículo seleccionado para comprar en el carrito.')
      return false
    }

    // 2. Validar dirección seleccionada
    const direccionActiva = direcciones.find(d => d.id === direccionSeleccionadaId)
    if (!direccionActiva) {
      setErrorTransaccion('Por favor selecciona o ingresa una dirección de entrega en Quito.')
      return false
    }

    // 3. Validar datos fiscales seleccionados
    const fiscalActivo = datosFiscales.find(f => f.id === fiscalSeleccionadoId)
    if (!fiscalActivo) {
      setErrorTransaccion('Por favor selecciona o ingresa tus datos fiscales para la facturación.')
      return false
    }

    // 4. Validar tarjeta de crédito/débito en el navegador (Algoritmo de Luhn)
    const erroresValidacionPago = {}

    if (!datosTarjeta.titular.trim()) {
      erroresValidacionPago.titular = 'Ingresa el nombre del titular de la tarjeta.'
    }

    const numeroLimpio = datosTarjeta.numero.replace(/\D/g, '')
    if (!numeroLimpio) {
      erroresValidacionPago.numero = 'Ingresa el número de tarjeta.'
    } else if (!validarAlgoritmoLuhn(numeroLimpio)) {
      erroresValidacionPago.numero = 'El número de tarjeta no es válido.'
    }

    const validacionExp = validarFechaExpiracion(datosTarjeta.expiracion)
    if (!validacionExp.esValida) {
      erroresValidacionPago.expiracion = validacionExp.mensaje
    }

    const validacionCvv = validarCvv(datosTarjeta.cvv, marcaTarjeta)
    if (!validacionCvv.esValida) {
      erroresValidacionPago.cvv = validacionCvv.mensaje
    }

    if (Object.keys(erroresValidacionPago).length > 0) {
      setErroresPago(erroresValidacionPago)
      setErrorTransaccion('Corrige los datos de la tarjeta antes de continuar.')
      return false
    }

    // 5. Iniciar proceso transaccional
    setProcesando(true)

    try {
      const comprobante = await CheckoutModelo.procesarPedidoTransaccional({
        usuario,
        direccion: direccionActiva,
        fiscal: fiscalActivo,
        articulosComprados: articulosSeleccionados,
        totales,
        datosPago: {
          numeroTarjeta: datosTarjeta.numero,
          titular: datosTarjeta.titular,
          marca: marcaTarjeta
        }
      })

      // Eliminar del carrito solo los artículos comprados
      eliminarArticulosComprados(articulosSeleccionados)

      setOrdenConfirmada(comprobante)
      setProcesando(false)
      return true
    } catch (err) {
      console.error('Error al procesar la compra transaccional:', err)
      setErrorTransaccion(err.message || 'Ocurrió un error al procesar el pedido. Intenta nuevamente.')
      setProcesando(false)
      return false
    }
  }, [
    articulosSeleccionados,
    direcciones,
    direccionSeleccionadaId,
    datosFiscales,
    fiscalSeleccionadoId,
    datosTarjeta,
    marcaTarjeta,
    usuario,
    totales,
    eliminarArticulosComprados
  ])

  return {
    // Direcciones
    direcciones,
    direccionSeleccionadaId,
    setDireccionSeleccionadaId,
    direccionSeleccionada: direcciones.find(d => d.id === direccionSeleccionadaId),
    modoNuevaDireccion,
    setModoNuevaDireccion,
    guardandoDireccion,
    formNuevaDireccion,
    actualizarCampoNuevaDireccion,
    guardarNuevaDireccion,
    erroresDireccion,
    sectoresQuito: SECTORES_QUITO,

    // Fiscales
    datosFiscales,
    fiscalSeleccionadoId,
    setFiscalSeleccionadoId,
    fiscalSeleccionado: datosFiscales.find(f => f.id === fiscalSeleccionadoId),
    modoNuevoFiscal,
    setModoNuevoFiscal,
    guardandoFiscal,
    formNuevoFiscal,
    actualizarCampoNuevoFiscal,
    guardarNuevoDatoFiscal,
    erroresFiscal,

    // Pago con tarjeta
    datosTarjeta,
    marcaTarjeta,
    erroresPago,
    actualizarCampoTarjeta,

    // Transacción y comprobante
    articulosSeleccionados,
    totales,
    cargandoInicial,
    procesando,
    errorTransaccion,
    ordenConfirmada,
    confirmarCompra
  }
}
