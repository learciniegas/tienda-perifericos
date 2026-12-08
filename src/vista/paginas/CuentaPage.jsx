/**
 * VISTA: CuentaPage.jsx
 * Gestión integral de cuenta de usuario:
 * - Gestionar Direcciones de entrega en Quito (Release 1).
 * - Gestionar Datos Fiscales con Cédula/RUC (Release 2).
 * - Cambio de Correo y Perfil (Release 2) / Recuperación de Contraseña (Release 1).
 * - Historial de Pedidos con Filtros de Búsqueda y Estado (Release 1 / Release 2).
 */

import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAutenticacion } from '../../controlador/useAuth'
import { CheckoutModelo, SECTORES_QUITO } from '../../modelo/checkoutModelo'
import {
  validarDireccionEnvio,
  validarDatosFiscales,
  validarNombrePersona,
  validarCorreoElectronico
} from '../../modelo/validadorModelo'
import { guardarResenaProducto } from '../../modelo/catalogoModelo'
import { IconoPeriferico } from '../componentes/PeripheralIcon'

/**
 * Página de cuenta que reúne pedidos, direcciones, datos fiscales y seguridad del perfil.
 * Usuario y acciones de autenticación vienen del contexto; las operaciones de datos usan modelos.
 */
export function PaginaCuenta() {
  const { usuario, actualizarPerfil, cerrarSesion, recuperarContrasena } = useAutenticacion()
  const navigate = useNavigate()
  const location = useLocation()

  // Inicializa la pestaña con el fragmento de URL para permitir enlaces directos a cada sección.
  const obtenerPestanaInicial = () => {
    if (location.hash === '#fiscales') return 'fiscales'
    if (location.hash === '#direcciones') return 'direcciones'
    if (location.hash === '#seguridad') return 'seguridad'
    if (location.hash === '#pedidos') return 'pedidos'
    return 'pedidos'
  }

  const [pestanaActiva, setPestanaActiva] = useState(obtenerPestanaInicial)

  // 1. Estado de Direcciones
  const [direcciones, setDirecciones] = useState([])
  const [modoNuevaDireccion, setModoNuevaDireccion] = useState(false)
  const [guardandoDir, setGuardandoDir] = useState(false)
  const [formDireccion, setFormDireccion] = useState({
    alias: '',
    sector: SECTORES_QUITO[0],
    calle_principal: '',
    numeracion: '',
    referencia: '',
    es_predeterminada: false
  })
  const [erroresDir, setErroresDir] = useState({})

  // 2. Estado de Fiscales
  const [datosFiscales, setDatosFiscales] = useState([])
  const [modoNuevoFiscal, setModoNuevoFiscal] = useState(false)
  const [guardandoFisc, setGuardandoFisc] = useState(false)
  const [formFiscal, setFormFiscal] = useState({
    tipo: 'cedula',
    identificacion_fiscal: '',
    razon_social: '',
    direccion_fiscal: '',
    es_predeterminado: false
  })
  const [erroresFisc, setErroresFisc] = useState({})

  // 3. Estado de Perfil y Cambio de Correo
  const [nombreEditado, setNombreEditado] = useState(usuario?.nombre || '')
  const [correoEditado, setCorreoEditado] = useState(usuario?.email || '')
  const [mensajePerfil, setMensajePerfil] = useState('')

  // 4. Estado de Historial de Pedidos y Filtros
  const [historialPedidos, setHistorialPedidos] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [busquedaPedido, setBusquedaPedido] = useState('')

  // 5. Estado de Valoración y Reseña de Producto (Release 3)
  const [productoParaCalificar, setProductoParaCalificar] = useState(null)
  const [calificacionEstrellas, setCalificacionEstrellas] = useState(5)
  const [tituloResena, setTituloResena] = useState('')
  const [comentarioResena, setComentarioResena] = useState('')
  const [guardandoResena, setGuardandoResena] = useState(false)
  const [mensajeResenaExito, setMensajeResenaExito] = useState('')
  const [errorResena, setErrorResena] = useState('')

  useEffect(() => {
    let activo = true

    if (!usuario?.autenticado || !usuario?.id) return

    Promise.all([
      CheckoutModelo.obtenerDirecciones(usuario),
      CheckoutModelo.obtenerDatosFiscales(usuario),
      CheckoutModelo.obtenerHistorialPedidos(usuario.id)
    ]).then(([dirs, fisc, hist]) => {
      if (!activo) return
      setDirecciones(dirs)
      setDatosFiscales(fisc)
      setHistorialPedidos(hist)
    }).catch(err => {
      if (activo) console.warn('Error al cargar datos de cuenta:', err)
    })

    return () => {
      activo = false
    }
  }, [usuario])

  // Sincronizar periódicamente el estado de los pedidos directamente desde Supabase TX
  useEffect(() => {
    if (pestanaActiva !== 'pedidos' || !usuario?.autenticado || !usuario?.id) return

    const intervalo = setInterval(async () => {
      const actualizados = await CheckoutModelo.obtenerHistorialPedidos(usuario.id)
      setHistorialPedidos(actualizados)
    }, 15000)

    return () => clearInterval(intervalo)
  }, [pestanaActiva, usuario?.autenticado, usuario?.id])

  // Redirigir a login si es invitado
  if (!usuario?.autenticado) {
    return (
      <div className="account-page-container">
        <div className="empty-cart-card" role="region" aria-label="Acceso a cuenta requerido">
          <IconoPeriferico tipo="user" size={64} className="empty-cart-icon" />
          <h1>Inicia sesión para gestionar tu cuenta</h1>
          <p>Debes acceder con tus credenciales para administrar tus direcciones de entrega, perfiles fiscales e historial de pedidos.</p>
          <div className="actions-row mt-4">
            <Link to="/login?redirect=/cuenta" className="btn-primary">
              Iniciar sesión o Registrarse
            </Link>
            <Link to="/catalogo" className="btn-secondary">
              Volver al catálogo
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // --- Manejadores de Direcciones ---
  const guardarDireccion = async (e) => {
    e.preventDefault()
    setErroresDir({})

    const validacion = validarDireccionEnvio(formDireccion)
    if (!validacion.esValida) {
      setErroresDir(validacion.errores)
      return
    }

    setGuardandoDir(true)
    try {
      const actualizadas = await CheckoutModelo.guardarDireccion(formDireccion, usuario)
      setDirecciones(actualizadas)
      setModoNuevaDireccion(false)
      setFormDireccion({
        alias: '',
        sector: SECTORES_QUITO[0],
        calle_principal: '',
        numeracion: '',
        referencia: '',
        es_predeterminada: false
      })
      setErroresDir({})
    } catch (err) {
      setErroresDir({ general: err.message || 'No fue posible guardar la dirección.' })
    } finally {
      setGuardandoDir(false)
    }
  }

  const borrarDireccion = async (id) => {
    const actualizadas = await CheckoutModelo.eliminarDireccion(id, usuario)
    setDirecciones(actualizadas)
  }

  const fijarDireccionPredeterminada = async (id) => {
    const actualizadas = await CheckoutModelo.establecerDireccionPredeterminada(id, usuario)
    setDirecciones(actualizadas)
  }

  // --- Manejadores de Fiscales ---
  const guardarFiscal = async (e) => {
    e.preventDefault()
    setErroresFisc({})

    const validacion = validarDatosFiscales(formFiscal)
    if (!validacion.esValida) {
      setErroresFisc(validacion.errores)
      return
    }

    setGuardandoFisc(true)
    try {
      const actualizados = await CheckoutModelo.guardarDatoFiscal(formFiscal, usuario)
      setDatosFiscales(actualizados)
      setModoNuevoFiscal(false)
      setFormFiscal({
        tipo: 'cedula',
        identificacion_fiscal: '',
        razon_social: '',
        direccion_fiscal: '',
        es_predeterminado: false
      })
      setErroresFisc({})
    } catch (err) {
      setErroresFisc({ general: err.message || 'No fue posible guardar los datos fiscales.' })
    } finally {
      setGuardandoFisc(false)
    }
  }

  const borrarFiscal = async (id) => {
    const actualizados = await CheckoutModelo.eliminarDatoFiscal(id, usuario)
    setDatosFiscales(actualizados)
  }

  const fijarFiscalPredeterminado = async (id) => {
    const actualizados = await CheckoutModelo.establecerDatoFiscalPredeterminado(id, usuario)
    setDatosFiscales(actualizados)
  }

  // --- Manejador de Perfil con validación estricta de base de datos ---
  const guardarPerfil = async (e) => {
    e.preventDefault()
    setMensajePerfil('')

    const valNombre = validarNombrePersona(nombreEditado)
    if (!valNombre.esValido) {
      setMensajePerfil(`⚠️ ${valNombre.mensaje}`)
      return
    }

    const valCorreo = validarCorreoElectronico(correoEditado)
    if (!valCorreo.esValido) {
      setMensajePerfil(`⚠️ ${valCorreo.mensaje}`)
      return
    }

    try {
      const res = await actualizarPerfil({ nombre: nombreEditado.trim(), email: correoEditado.trim().toLowerCase() })
      if (res?.cambioEmailPendiente) {
        setMensajePerfil(`✓ Perfil actualizado. Hemos enviado un correo de confirmación a ${correoEditado}. Por favor confirma el enlace para que el cambio de correo sea efectivo.`)
      } else {
        setMensajePerfil('✓ Perfil actualizado con éxito en la base de datos.')
      }
      setTimeout(() => setMensajePerfil(''), 6000)
    } catch (err) {
      setMensajePerfil(`⚠️ ${err.message || 'Ocurrió un error al guardar los cambios.'}`)
    }
  }

  const enviarRecuperacion = async () => {
    try {
      await recuperarContrasena(usuario.email)
      setMensajePerfil(`✓ Enlace de restablecimiento de contraseña enviado a ${usuario.email}.`)
    } catch {
      setMensajePerfil('No se pudo enviar el correo de recuperación.')
    }
  }

  // --- Manejador de Valoración de Producto (Release 3) ---
  const manejarGuardarResenaCuenta = async (e) => {
    e.preventDefault()
    if (!productoParaCalificar) return

    setGuardandoResena(true)
    setErrorResena('')
    try {
      await guardarResenaProducto({
        productoId: productoParaCalificar.id || productoParaCalificar.producto_id,
        calificacion: calificacionEstrellas,
        titulo: tituloResena.trim() || undefined,
        comentario: comentarioResena.trim() || undefined,
        ciudad: 'Quito, Pichincha'
      })

      setMensajeResenaExito(`✓ ¡Muchas gracias! Tu valoración para ${productoParaCalificar.nombre} ha sido guardada.`)
      setTimeout(() => {
        setMensajeResenaExito('')
        setProductoParaCalificar(null)
        setTituloResena('')
        setComentarioResena('')
        setCalificacionEstrellas(5)
      }, 2500)
    } catch (err) {
      console.warn('Error al guardar reseña:', err)
      setErrorResena(err.message || 'No se pudo guardar la reseña. Inténtalo de nuevo.')
    } finally {
      setGuardandoResena(false)
    }
  }

  // --- Filtros de Historial de Pedidos ---
  const pedidosFiltrados = historialPedidos.filter((pedido) => {
    // Filtro por estado usando estadoId numérico real de la base de datos
    if (filtroEstado !== 'todos') {
      const estadoId = Number(pedido.estadoId)
      if (filtroEstado === 'preparacion' && estadoId !== 2) return false
      if (filtroEstado === 'camino' && estadoId !== 3) return false
      if (filtroEstado === 'entregado' && estadoId !== 4) return false
    }
    // Filtro por texto
    if (busquedaPedido.trim()) {
      const termino = busquedaPedido.trim().toLowerCase()
      const coincideCodigo = pedido.codigo?.toLowerCase().includes(termino)
      const coincideArticulo = pedido.articulos?.some(a => a.nombre?.toLowerCase().includes(termino))
      return coincideCodigo || coincideArticulo
    }
    return true
  })

  return (
    <div className="account-page-container">
      {/* Encabezado de la Cuenta */}
      <div className="account-header-zone">
        <div className="account-user-banner">
          <div className="user-avatar-circle" aria-hidden="true">
            {usuario.nombre ? usuario.nombre.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="user-banner-text">
            <h1 className="account-main-title">Mi Cuenta: {usuario.nombre}</h1>
            <p className="account-email-legend">
              Sesión activa: <strong>{usuario.email}</strong> • Cobertura: Quito, Pichincha
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await cerrarSesion()
            navigate('/')
          }}
          className="btn-secondary btn-logout"
          aria-label="Cerrar sesión de mi cuenta"
        >
          Cerrar sesión
        </button>
      </div>

      {/* Navegación por pestañas accesibles */}
      <div className="account-tabs-wrapper" role="tablist" aria-label="Secciones de mi cuenta">
        <button
          type="button"
          role="tab"
          id="tab-pedidos-btn"
          aria-selected={pestanaActiva === 'pedidos'}
          aria-controls="panel-pedidos"
          className={`account-tab-btn ${pestanaActiva === 'pedidos' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('pedidos')}
        >
          📦 Historial de Pedidos ({historialPedidos.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-direcciones-btn"
          aria-selected={pestanaActiva === 'direcciones'}
          aria-controls="panel-direcciones"
          className={`account-tab-btn ${pestanaActiva === 'direcciones' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('direcciones')}
        >
          📍 Mis Direcciones en Quito ({direcciones.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-fiscales-btn"
          aria-selected={pestanaActiva === 'fiscales'}
          aria-controls="panel-fiscales"
          className={`account-tab-btn ${pestanaActiva === 'fiscales' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('fiscales')}
        >
          📄 Datos Fiscales y RUC ({datosFiscales.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-seguridad-btn"
          aria-selected={pestanaActiva === 'seguridad'}
          aria-controls="panel-seguridad"
          className={`account-tab-btn ${pestanaActiva === 'seguridad' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('seguridad')}
        >
          ⚙️ Perfil y Seguridad
        </button>
      </div>

      {/* ========================================================
          PANEL 1: HISTORIAL DE PEDIDOS CON FILTROS (Release 1 / Release 2)
          ======================================================== */}
      {pestanaActiva === 'pedidos' && (
        <section
          id="panel-pedidos"
          role="tabpanel"
          aria-labelledby="tab-pedidos-btn"
          className="account-panel-card"
        >
          <div className="panel-header-toolbar">
            <div>
              <h2 className="panel-title">Historial de mis Pedidos</h2>
              <p className="panel-subtitle">Consulta y filtra el estado de despacho de tus periféricos comprados.</p>
            </div>

            {/* Controles de Búsqueda y Filtro de Estado (Release 2) */}
            <div className="orders-filter-controls">
              <label htmlFor="search-order-input" className="sr-only">Buscar pedido por código o producto</label>
              <input
                type="search"
                id="search-order-input"
                placeholder="Buscar por código (#ORD) o periférico..."
                value={busquedaPedido}
                onChange={(e) => setBusquedaPedido(e.target.value)}
                className="filter-search-input"
              />

              <label htmlFor="filter-status-select" className="sr-only">Filtrar por estado del pedido</label>
              <select
                id="filter-status-select"
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="filter-status-dropdown"
              >
                <option value="todos">Todos los estados</option>
                <option value="preparacion">En preparación</option>
                <option value="camino">En camino (Quito)</option>
                <option value="entregado">Entregado</option>
              </select>
            </div>
          </div>

          {pedidosFiltrados.length === 0 ? (
            <div className="empty-panel-box">
              <IconoPeriferico tipo="cart" size={48} />
              <p>No se encontraron pedidos con los criterios de búsqueda aplicados.</p>
              {historialPedidos.length === 0 && (
                <Link to="/catalogo" className="btn-primary mt-2">
                  Explorar catálogo de periféricos
                </Link>
              )}
            </div>
          ) : (
            <div className="orders-history-list">
              {pedidosFiltrados.map((pedido) => (
                <article key={pedido.codigo} className="order-history-card">
                  <div className="order-history-header">
                    <div>
                      <span className="order-code-badge">#{pedido.codigo}</span>
                      <span className="order-date-text">
                        Fecha: {pedido.fecha} {pedido.hora ? `• ${pedido.hora}` : ''}
                      </span>
                    </div>
                    <div className="order-status-badge-group">
                      <span className="status-pill status-in-progress">
                        {pedido.estadoActual || 'En preparación'}
                      </span>
                      <strong className="order-total-badge">
                        ${Number(pedido.totales?.total || 0).toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  <div className="order-history-body">
                    <div className="order-items-compact-list">
                      <strong>Artículos:</strong>
                      <ul className="order-items-detailed-list">
                        {(pedido.articulos || []).map((art, idx) => (
                          <li key={idx} className="order-item-detailed-row">
                            <div className="item-text-info">
                              <span className="item-qty-name">{art.cantidad}x {art.nombre}</span>
                              <span className="item-price-tag">(${Number(art.precio).toFixed(2)})</span>
                            </div>
                            <button
                              type="button"
                              className="btn-secondary btn-rate-inline"
                              onClick={() => setProductoParaCalificar(art)}
                              aria-label={`Calificar y valorar ${art.nombre}`}
                            >
                              ★ Valorar periférico
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="order-address-compact">
                      <strong>Destino de entrega:</strong>
                      <p>
                        {pedido.direccionEnvio?.callePrincipal || pedido.direccionEnvio?.calle_principal || 'Dirección de Quito'}, {pedido.direccionEnvio?.sector || 'Pichincha'}
                      </p>
                    </div>
                  </div>

                  <div className="order-history-actions">
                    <Link
                      to={`/seguimiento?orden=${pedido.codigo}`}
                      className="btn-primary btn-track-link"
                      aria-label={`Rastrear pedido ${pedido.codigo} en tiempo real`}
                    >
                      <IconoPeriferico tipo="truck" size={16} />
                      <span>Rastrear despacho (#{pedido.codigo})</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========================================================
          PANEL 2: GESTIONAR DIRECCIONES EN QUITO (Release 1)
          ======================================================== */}
      {pestanaActiva === 'direcciones' && (
        <section
          id="panel-direcciones"
          role="tabpanel"
          aria-labelledby="tab-direcciones-btn"
          className="account-panel-card"
        >
          <div className="panel-header-toolbar">
            <div>
              <h2 className="panel-title">Gestionar Direcciones de Entrega</h2>
              <p className="panel-subtitle">Administra tus ubicaciones residenciales y corporativas en Quito y Pichincha.</p>
            </div>
            {!modoNuevaDireccion && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setModoNuevaDireccion(true)}
              >
                + Nueva dirección en Quito
              </button>
            )}
          </div>

          {modoNuevaDireccion && (
            <form onSubmit={guardarDireccion} className="account-add-form" aria-label="Agregar nueva dirección">
              <h3 className="new-entry-title">Registrar nueva dirección en Quito</h3>
              {erroresDir.general && (
                <div className="checkout-error-alert" role="alert" style={{ marginBottom: '12px' }}>
                  <p>{erroresDir.general}</p>
                </div>
              )}
              
              <div className="form-field">
                <label htmlFor="cta-dir-sector">Sector de Quito *</label>
                <select
                  id="cta-dir-sector"
                  value={formDireccion.sector}
                  onChange={(e) => setFormDireccion({ ...formDireccion, sector: e.target.value })}
                  className="form-input"
                  required
                >
                  {SECTORES_QUITO.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="cta-dir-calle">Calle Principal *</label>
                  <input
                    type="text"
                    id="cta-dir-calle"
                    placeholder="Ej: Av. Naciones Unidas"
                    value={formDireccion.calle_principal}
                    onChange={(e) => setFormDireccion({ ...formDireccion, calle_principal: e.target.value })}
                    className="form-input"
                    required
                  />
                  {erroresDir.calle_principal && <span className="field-error-text">{erroresDir.calle_principal}</span>}
                </div>

                <div className="form-field">
                  <label htmlFor="cta-dir-num">Numeración / Intersección *</label>
                  <input
                    type="text"
                    id="cta-dir-num"
                    placeholder="Ej: E2-45 y Shyris"
                    value={formDireccion.numeracion}
                    onChange={(e) => setFormDireccion({ ...formDireccion, numeracion: e.target.value })}
                    className="form-input"
                    required
                  />
                  {erroresDir.numeracion && <span className="field-error-text">{erroresDir.numeracion}</span>}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="cta-dir-alias">Alias de la dirección</label>
                  <input
                    type="text"
                    id="cta-dir-alias"
                    placeholder="Ej: Casa, Oficina, Taller"
                    value={formDireccion.alias}
                    onChange={(e) => setFormDireccion({ ...formDireccion, alias: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="cta-dir-ref">Referencia de entrega *</label>
                  <input
                    type="text"
                    id="cta-dir-ref"
                    placeholder="Ej: Portón negro frente a la farmacia"
                    value={formDireccion.referencia}
                    onChange={(e) => setFormDireccion({ ...formDireccion, referencia: e.target.value })}
                    className={`form-input ${erroresDir.referencia ? 'input-error' : ''}`}
                    required
                  />
                  {erroresDir.referencia && <span className="field-error-text" role="alert">{erroresDir.referencia}</span>}
                </div>
              </div>

              <div className="form-checkbox-row">
                <label className="checkbox-inline-label">
                  <input
                    type="checkbox"
                    checked={formDireccion.es_predeterminada}
                    onChange={(e) => setFormDireccion({ ...formDireccion, es_predeterminada: e.target.checked })}
                    className="cart-checkbox"
                  />
                  <span>Establecer como dirección predeterminada</span>
                </label>
              </div>

              <div className="form-buttons-row">
                <button type="submit" className="btn-primary" disabled={guardandoDir}>
                  {guardandoDir ? 'Guardando dirección...' : 'Guardar dirección'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setModoNuevaDireccion(false)} disabled={guardandoDir}>Cancelar</button>
              </div>
            </form>
          )}

          {direcciones.length === 0 && !modoNuevaDireccion ? (
            <div className="empty-panel-box">
              <IconoPeriferico tipo="map-pin" size={48} />
              <p>Aún no tienes direcciones registradas en Quito.</p>
              <button
                type="button"
                className="btn-primary mt-2"
                onClick={() => setModoNuevaDireccion(true)}
              >
                + Agregar mi primera dirección de entrega
              </button>
            </div>
          ) : (
            <div className="cards-grid-2">
              {direcciones.map((dir) => (
                <div key={dir.id} className="address-display-card">
                  <div className="card-top-row">
                    <strong className="alias-badge">{dir.alias}</strong>
                    {dir.es_predeterminada ? (
                      <span className="default-pill-badge">Predeterminada</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fijarDireccionPredeterminada(dir.id)}
                        className="btn-set-default"
                      >
                        Hacer predeterminada
                      </button>
                    )}
                  </div>
                  <p className="address-text-main">{dir.calle_principal} {dir.numeracion}</p>
                  <p className="address-text-sub">📍 Sector: {dir.sector}, Quito, Pichincha</p>
                  {dir.referencia && <p className="address-ref">Ref: {dir.referencia}</p>}

                  <div className="card-actions-bottom">
                    <button
                      type="button"
                      onClick={() => borrarDireccion(dir.id)}
                      className="btn-delete-card"
                      aria-label={`Eliminar dirección ${dir.alias}`}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========================================================
          PANEL 3: GESTIONAR DATOS FISCALES (Release 2)
          ======================================================== */}
      {pestanaActiva === 'fiscales' && (
        <section
          id="panel-fiscales"
          role="tabpanel"
          aria-labelledby="tab-fiscales-btn"
          className="account-panel-card"
        >
          <div className="panel-header-toolbar">
            <div>
              <h2 className="panel-title">Datos Fiscales para Facturación</h2>
              <p className="panel-subtitle">Administra tus perfiles de Cédula o RUC ecuatoriano para emisión de facturas electrónicas.</p>
            </div>
            {!modoNuevoFiscal && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setModoNuevoFiscal(true)}
              >
                + Nuevo perfil fiscal
              </button>
            )}
          </div>

          {modoNuevoFiscal && (
            <form onSubmit={guardarFiscal} className="account-add-form" aria-label="Agregar datos fiscales">
              <h3 className="new-entry-title">Registrar datos de facturación</h3>
              {erroresFisc.general && (
                <div className="checkout-error-alert" role="alert" style={{ marginBottom: '12px' }}>
                  <p>{erroresFisc.general}</p>
                </div>
              )}

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="cta-fisc-tipo">Tipo de Identificación *</label>
                  <select
                    id="cta-fisc-tipo"
                    value={formFiscal.tipo}
                    onChange={(e) => setFormFiscal({ ...formFiscal, tipo: e.target.value })}
                    className="form-input"
                  >
                    <option value="cedula">Cédula de Identidad (10 dígitos)</option>
                    <option value="ruc">RUC (13 dígitos)</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="cta-fisc-id">
                    {formFiscal.tipo === 'ruc' ? 'Número de RUC' : 'Número de Cédula'} *
                  </label>
                  <input
                    type="text"
                    id="cta-fisc-id"
                    placeholder={formFiscal.tipo === 'ruc' ? '1792145678001' : '1723456789'}
                    maxLength={formFiscal.tipo === 'ruc' ? 13 : 10}
                    value={formFiscal.identificacion_fiscal}
                    onChange={(e) => setFormFiscal({ ...formFiscal, identificacion_fiscal: e.target.value })}
                    className="form-input"
                    required
                  />
                  {erroresFisc.identificacion_fiscal && (
                    <span className="field-error-text">{erroresFisc.identificacion_fiscal}</span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="cta-fisc-razon">Razón Social o Nombre Completo *</label>
                <input
                  type="text"
                  id="cta-fisc-razon"
                  placeholder="Ej: Luis Morales Arciniegas"
                  value={formFiscal.razon_social}
                  onChange={(e) => setFormFiscal({ ...formFiscal, razon_social: e.target.value })}
                  className="form-input"
                  required
                />
                {erroresFisc.razon_social && <span className="field-error-text">{erroresFisc.razon_social}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="cta-fisc-dir">Dirección fiscal en Pichincha *</label>
                <input
                  type="text"
                  id="cta-fisc-dir"
                  placeholder="Ej: Av. República del Salvador N36-84, Quito"
                  value={formFiscal.direccion_fiscal}
                  onChange={(e) => setFormFiscal({ ...formFiscal, direccion_fiscal: e.target.value })}
                  className={`form-input ${erroresFisc.direccion_fiscal ? 'input-error' : ''}`}
                  required
                />
                {erroresFisc.direccion_fiscal && <span className="field-error-text" role="alert">{erroresFisc.direccion_fiscal}</span>}
              </div>

              <div className="form-checkbox-row">
                <label className="checkbox-inline-label">
                  <input
                    type="checkbox"
                    checked={formFiscal.es_predeterminado}
                    onChange={(e) => setFormFiscal({ ...formFiscal, es_predeterminado: e.target.checked })}
                    className="cart-checkbox"
                  />
                  <span>Establecer como perfil fiscal predeterminado</span>
                </label>
              </div>

              <div className="form-buttons-row">
                <button type="submit" className="btn-primary" disabled={guardandoFisc}>
                  {guardandoFisc ? 'Guardando perfil...' : 'Guardar perfil fiscal'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setModoNuevoFiscal(false)} disabled={guardandoFisc}>Cancelar</button>
              </div>
            </form>
          )}

          {datosFiscales.length === 0 && !modoNuevoFiscal ? (
            <div className="empty-panel-box">
              <IconoPeriferico tipo="file-text" size={48} />
              <p>Aún no tienes perfiles de datos fiscales registrados para facturación.</p>
              <button
                type="button"
                className="btn-primary mt-2"
                onClick={() => setModoNuevoFiscal(true)}
              >
                + Registrar mis primeros datos fiscales
              </button>
            </div>
          ) : (
            <div className="cards-grid-2">
              {datosFiscales.map((fisc) => (
                <div key={fisc.id} className="address-display-card">
                  <div className="card-top-row">
                    <strong className="alias-badge">{fisc.razon_social}</strong>
                    {fisc.es_predeterminado ? (
                      <span className="default-pill-badge">Predeterminado</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fijarFiscalPredeterminado(fisc.id)}
                        className="btn-set-default"
                      >
                        Hacer predeterminado
                      </button>
                    )}
                  </div>
                  <p className="address-text-main">
                    <strong>{fisc.tipo === 'ruc' ? 'RUC' : 'Cédula'}:</strong> {fisc.identificacion_fiscal}
                  </p>
                  {fisc.direccion_fiscal && (
                    <p className="address-text-sub">Dirección: {fisc.direccion_fiscal}</p>
                  )}

                  <div className="card-actions-bottom">
                    <button
                      type="button"
                      onClick={() => borrarFiscal(fisc.id)}
                      className="btn-delete-card"
                      aria-label={`Eliminar perfil fiscal ${fisc.razon_social}`}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========================================================
          PANEL 4: PERFIL Y SEGURIDAD (Release 1 y Release 2)
          ======================================================== */}
      {pestanaActiva === 'seguridad' && (
        <section
          id="panel-seguridad"
          role="tabpanel"
          aria-labelledby="tab-seguridad-btn"
          className="account-panel-card"
        >
          <div className="panel-header-toolbar">
            <div>
              <h2 className="panel-title">Perfil y Cambio de Correo</h2>
              <p className="panel-subtitle">Administra tus datos personales y credenciales de acceso a la tienda.</p>
            </div>
          </div>

          {mensajePerfil && (
            <div className="auth-alert auth-alert-success" role="status" aria-live="polite">
              <span className="alert-icon" aria-hidden="true">✓</span>
              <p>{mensajePerfil}</p>
            </div>
          )}

          <form onSubmit={guardarPerfil} className="account-profile-form">
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="perfil-nombre">Nombre y Apellido *</label>
                <input
                  type="text"
                  id="perfil-nombre"
                  value={nombreEditado}
                  onChange={(e) => setNombreEditado(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="perfil-correo">Correo Electrónico (Cambio de Correo) *</label>
                <input
                  type="email"
                  id="perfil-correo"
                  value={correoEditado}
                  onChange={(e) => setCorreoEditado(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Guardar cambios de perfil
            </button>
          </form>

          <hr className="detail-divider my-6" />

          {/* Sección de Recuperación y Seguridad */}
          <div className="security-subbox">
            <h3 className="new-entry-title">Seguridad y Restablecimiento de Contraseña</h3>
            <p className="security-desc">
              Si deseas cambiar tu contraseña de acceso, te enviaremos un correo de verificación seguro.
            </p>
            <button
              type="button"
              onClick={enviarRecuperacion}
              className="btn-secondary"
            >
              Enviar correo para restablecer contraseña
            </button>
          </div>
        </section>
      )}

      {/* Modal Accesible de Valoración de Producto (Release 3) */}
      {productoParaCalificar && (
        <div className="modal-backdrop-overlay" role="presentation">
          <div
            className="modal-dialog-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-rate-title"
          >
            <div className="modal-dialog-header">
              <h2 id="dialog-rate-title" className="modal-title">
                Valorar periférico: {productoParaCalificar.nombre}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setProductoParaCalificar(null)}
                aria-label="Cerrar ventana de valoración"
              >
                ✕
              </button>
            </div>

            {errorResena && (
              <div className="auth-alert auth-alert-error mt-4" role="alert" aria-live="assertive">
                <span className="alert-icon" aria-hidden="true">⚠️</span>
                <p>{errorResena}</p>
              </div>
            )}

            {mensajeResenaExito ? (
              <div className="auth-alert auth-alert-success mt-4" role="status" aria-live="polite">
                <span className="alert-icon" aria-hidden="true">✓</span>
                <p>{mensajeResenaExito}</p>
              </div>
            ) : (
              <form onSubmit={manejarGuardarResenaCuenta} className="modal-review-form" aria-label={`Formulario para valorar ${productoParaCalificar.nombre}`}>
                <fieldset className="star-rating-fieldset">
                  <legend className="star-rating-legend">
                    Puntuación (1 a 5 estrellas) <span className="required-star">*</span>
                  </legend>
                  <div className="star-picker-buttons" role="radiogroup" aria-label="Calificación de 1 a 5 estrellas">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        role="radio"
                        aria-checked={calificacionEstrellas === num}
                        className={`star-pick-btn ${calificacionEstrellas >= num ? 'is-selected' : ''}`}
                        onClick={() => setCalificacionEstrellas(num)}
                        aria-label={`${num} ${num === 1 ? 'estrella' : 'estrellas'}`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="star-rating-label">
                      {calificacionEstrellas === 5 && '5 de 5 - Excelente'}
                      {calificacionEstrellas === 4 && '4 de 5 - Muy bueno'}
                      {calificacionEstrellas === 3 && '3 de 5 - Aceptable'}
                      {calificacionEstrellas === 2 && '2 de 5 - Regular'}
                      {calificacionEstrellas === 1 && '1 de 5 - Deficiente'}
                    </span>
                  </div>
                </fieldset>

                <div className="form-field">
                  <label htmlFor="modal-review-title">Título o resumen de tu opinión</label>
                  <input
                    type="text"
                    id="modal-review-title"
                    placeholder="Ej: Excelente respuesta en juegos y gran durabilidad"
                    value={tituloResena}
                    onChange={(e) => setTituloResena(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="modal-review-comment">
                    Tu opinión sobre el periférico <span className="required-star">*</span>
                  </label>
                  <textarea
                    id="modal-review-comment"
                    rows="3"
                    placeholder="Describe los aspectos clave de ergonomía, interruptores, sonido o conectividad..."
                    value={comentarioResena}
                    onChange={(e) => setComentarioResena(e.target.value)}
                    className="form-input form-textarea"
                    required
                  />
                </div>

                <div className="form-buttons-row">
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={guardandoResena}
                  >
                    {guardandoResena ? 'Guardando...' : 'Guardar y publicar opinión'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setProductoParaCalificar(null)}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
