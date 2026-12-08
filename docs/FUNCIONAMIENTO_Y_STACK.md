# Funcionamiento interno y stack tecnológico de Tienda de Periféricos

Material de estudio y referencia técnica para defensa académica. Cada afirmación está verificada directamente sobre el código fuente del repositorio `tienda-perifericos`.

---

## 1. Resumen del sitio

**Tienda de Periféricos** (`PERIFÉRICOS`) es una aplicación web de comercio electrónico B2C (*Business to Consumer*, venta directa al consumidor final) enfocada en hardware para videojuegos y trabajo profesional (teclados mecánicos, ratones, auriculares, cámaras web y alfombrillas), con entregas en Quito y la provincia de Pichincha, Ecuador (`index.html:9`, `src/vista/componentes/Header.jsx:69-79`, `src/modelo/checkoutModelo.js:19-30`).

### ¿Qué puede hacer un usuario en el sitio?
- **Explorar y buscar productos**: ver destacados en la página principal (`src/vista/paginas/LandingPage.jsx:22-93`), navegar por el catálogo completo, buscar por texto o sinónimos, filtrar por categoría y rango de precios, y ordenar por relevancia, precio o nombre (`src/vista/paginas/CatalogoPage.jsx:18-285`, `src/modelo/catalogoModelo.js:179-238`).
- **Ver el detalle de cada periférico**: consultar precio, descuento, disponibilidad real en almacén, descripción, tabla de especificaciones técnicas y reseñas verificadas (`src/vista/paginas/ProductoDetallePage.jsx:19-796`).
- **Administrar el carrito**: agregar unidades validando stock real, modificar cantidades, marcar o desmarcar qué artículos desea comprar en el próximo pedido (*selección parcial*), eliminar productos o vaciar el carrito (`src/vista/paginas/CarritoPage.jsx:19-323`, `src/controlador/CarritoContext.jsx:15-424`).
- **Finalizar compra (*Checkout*)**: elegir o registrar una dirección en Quito y datos fiscales (Cédula o RUC ecuatoriano), ingresar datos de tarjeta (validados en el navegador con el algoritmo de Luhn), confirmar el pedido en el servidor, imprimir o descargar el comprobante en HTML (`src/vista/paginas/CheckoutPage.jsx:17-1155`, `src/controlador/useCheckout.js:22-379`).
- **Autenticarse y gestionar su cuenta**: iniciar sesión, crear cuenta, recuperar/restablecer contraseña, editar perfil, administrar direcciones y datos fiscales, consultar historial de pedidos y publicar reseñas (`src/vista/paginas/LoginPage.jsx:18-412`, `src/vista/paginas/RestablecerContrasenaPage.jsx:16-238`, `src/vista/paginas/CuentaPage.jsx:27-1059`).
- **Rastrear pedidos y obtener soporte**: seguir el estado de despacho (`En preparación` → `En camino (Quito)` → `Entregado`), leer preguntas frecuentes (FAQ) y enviar consultas a soporte (`src/vista/paginas/SeguimientoPage.jsx:17-284`, `src/vista/paginas/FaqPage.jsx:16-122`, `src/vista/paginas/ContactoPage.jsx:17-252`).

### Diferencia entre invitado y usuario autenticado

| Capacidad | Usuario invitado | Usuario autenticado | Evidencia en código |
| :--- | :--- | :--- | :--- |
| Explorar catálogo, detalle, FAQ y contacto | Sí | Sí | `src/App.jsx:50-61` |
| Carrito de compras | Guardado en `localStorage` del navegador; valida stock contra Supabase TX | Guardado en la base de datos (`items_carrito` en Supabase Core); al iniciar sesión fusiona el carrito local | `src/controlador/CarritoContext.jsx:49-88`, `src/modelo/carritoModelo.js:23-112` |
| Finalizar compra (*Checkout*) | Redirigido a `/login?redirect=/checkout` | Puede completar pedidos transaccionales y descargar comprobantes | `src/vista/paginas/CheckoutPage.jsx:339-343`, `src/modelo/checkoutModelo.js:361-363` |
| Seguimiento de pedidos | Bloqueado; solicita iniciar sesión | Consulta pedidos propios en Supabase TX con actualización periódica | `src/vista/paginas/SeguimientoPage.jsx:126-148`, `supabase/functions/consultar-pedido/index.ts:81-108` |
| Direcciones, datos fiscales y cuenta | No persiste; redirige o muestra pantalla de acceso | CRUD completo en Supabase Core con funciones atómicas | `src/vista/paginas/CuentaPage.jsx:125-143`, `src/modelo/checkoutModelo.js:102-347` |
| Publicar reseñas | No permitido | Permitido solo si el servidor confirma que compró el producto | `src/vista/paginas/ProductoDetallePage.jsx:568-601`, `supabase/functions/publicar-resena/index.ts:96-128` |

---

## 2. Stack tecnológico (tabla resumen)

Las versiones exactas provienen de `package.json:12-28` y la configuración de runtime/despliegue de los archivos del proyecto.

| Tecnología y versión | Para qué se usa en ESTE proyecto | Evidencia en el código (`archivo:línea`) | Cómo verlo en el navegador |
| :--- | :--- | :--- | :--- |
| **React** (`^19.3.1`) | Construir la interfaz de usuario mediante componentes, estado, efectos, referencias y Context API | `package.json:14`, `src/main.jsx:5-13 (StrictMode)`, `src/App.jsx:33-73 (Aplicacion)` | Extensión **React Developer Tools** → pestaña *Components* y *Profiler* |
| **React DOM** (`^19.3.1`) | Conectar los componentes de React con el DOM real del navegador montando la app en `#root` | `package.json:15`, `src/main.jsx:6-10 (createRoot)` | *DevTools → Elements*: todo el HTML vive dentro de `<div id="root">` |
| **Vite** (`^8.3.5`) | Servidor de desarrollo rápido (módulos ES nativos y HMR) y empaquetador de producción (con Rolldown) | `package.json:7-10,27`, `vite.config.js:8-22`, `index.html:15` | *DevTools → Network*: en dev carga `/src/main.jsx` y `/@vite/client`; en prod carga `/assets/*.js` |
| **@vitejs/plugin-react** (`^6.1.2`) | Plugin de Vite que transforma sintaxis JSX a JavaScript y activa *Fast Refresh* en desarrollo | `package.json:22`, `vite.config.js:1,9 (react())` | *Network* en dev: petición `/@react-refresh`; editar un `.jsx` actualiza la vista sin recargar |
| **React Router** (`react-router-dom ^7.18.5`) | Navegación entre páginas sin recargar el navegador, rutas dinámicas (`/producto/:id`) y query params | `package.json:16`, `src/App.jsx:6,35,49-63 (BrowserRouter, Routes, Route)` | Cambiar de sección actualiza la barra de direcciones sin parpadeo ni descarga de nuevo `index.html` |
| **Supabase JS** (`@supabase/supabase-js ^2.118.0`) | Cliente oficial para consultar Postgres (PostgREST), invocar RPC y manejar Auth contra dos proyectos (`Core` y `TX`) | `package.json:13`, `src/config/supabaseClient.js:7,29-30 (createClient)` | *DevTools → Network* (filtro `supabase.co`): peticiones a `/rest/v1/`, `/auth/v1/` y `/functions/v1/` |
| **Supabase Backend** (PostgreSQL, Auth, RPC, `pg_cron`, Edge Functions en Deno/TypeScript) | Almacenar datos de negocio (`Core`) y transaccionales (`TX`), autenticación JWT, atomicidad SQL y lógica segura en servidor | `supabase/migrations/*.sql`, `supabase/functions/*/index.ts` | *Network* → llamadas a `/rest/v1/rpc/...` y `/functions/v1/registrar-pedido` |
| **JavaScript (ES Modules) + JSX** | Lenguaje único del frontend (`"type": "module"`, archivos `.js` y `.jsx`); **no** se usa TypeScript en `src/` | `package.json:5`, `eslint.config.js:14,22`, `src/App.jsx:33` | *DevTools → Sources* (en dev): los archivos `.jsx` aparecen en `src/` |
| **@types/react** (`^19.3.0`) y **@types/react-dom** (`^19.3.0`) | Proveen definiciones de tipos únicamente para autocompletado/ayuda del editor (sin `tsconfig.json`) | `package.json:20-21` | No aplica en el navegador (son dependencias solo de desarrollo para el editor) |
| **CSS plano** (`index.css`, `App.css`) | Estilos globales, variables CSS (`:root`), diseño responsivo, impresión y accesibilidad (sin Tailwind ni librerías de UI) | `src/index.css:1-287`, `src/App.css:1-5534`, `src/App.jsx:26-27` | *DevTools → Elements → Styles* o *Network* (`index-*.css` en producción) |
| **localStorage** (Web Storage API) | Guardar carrito de invitados (`tienda_perifericos_carrito_v2`) y resumen de sesión activa (`tienda_perifericos_sesion_activa_v1`) | `src/modelo/carritoModelo.js:15,25,55`, `src/controlador/AuthContext.jsx:21,88` | *DevTools → Application → Storage → Local Storage* |
| **ESLint** (`^10.13.0`), `@eslint/js` (`^9.39.5`), `globals` (`^17.13.0`), `eslint-plugin-react-hooks` (`^7.1.1`), `eslint-plugin-react-refresh` (`^0.5.7`) | Análisis estático de código JS/JSX, reglas de hooks de React y compatibilidad con Fast Refresh | `package.json:9,19,23-26`, `eslint.config.js:5-25` | No corre en el navegador; se verifica en consola con `npm run lint` |
| **Vercel** (configuración en `vercel.json`) | Hosting estático de `dist/`, regla *rewrite* para rutas SPA y cabeceras `Cache-Control` | `vercel.json:1-29` | En despliegue Vercel: *Network → Headers* muestra `Cache-Control` y recargar `/catalogo` responde `200 OK` |

---

## 3. Arquitectura y estructura de carpetas

El proyecto organiza el código frontend bajo el patrón **MVC** (*Modelo-Vista-Controlador*, mencionado en comentarios como MVC en `src/modelo/catalogoModelo.js:4` y como MVS en `src/App.jsx:3` y `src/vista/paginas/LandingPage.jsx:4`, según `README.md:30-35`). La idea es separar **qué datos existen y sus reglas** (`modelo`), **cómo se coordinan y comparten en la app** (`controlador`) y **cómo se muestran al usuario** (`vista`).

### Árbol de carpetas comentado

```text
tienda-perifericos/
├── index.html                  # Documento HTML único de entrada; contiene <div id="root">
├── package.json                # Dependencias, scripts (dev, build, lint, preview) y metadatos
├── vite.config.js              # Configuración de Vite, plugin de React y separación de chunks
├── eslint.config.js            # Reglas de calidad ESLint para JS/JSX, hooks y Fast Refresh
├── vercel.json                 # Reglas de reescritura SPA y caché HTTP para despliegue en Vercel
├── .env.example                # Plantilla de variables VITE_* necesarias para Supabase
├── .gitignore                  # Excluye node_modules, dist y archivos *.local (como .env.local)
├── public/
│   └── img/productos/          # 50 imágenes .webp estáticas servidas desde /img/productos/...
├── dist/                       # Carpeta generada por `npm run build` (lista para subir a Vercel)
├── src/
│   ├── main.jsx                # Punto de arranque: monta <Aplicacion /> en #root con StrictMode
│   ├── App.jsx                 # Raíz visual: BrowserRouter, proveedores de contexto y <Routes>
│   ├── index.css               # Variables CSS de tema, foco accesible, botones y toast global
│   ├── App.css                 # Hojas de estilo de layout, páginas, responsive e impresión
│   ├── assets/                 # Recursos SVG/PNG de plantilla (hero.png, react.svg, vite.svg)
│   ├── config/
│   │   └── supabaseClient.js   # Crea y exporta supabaseCore y supabaseTx desde import.meta.env
│   ├── modelo/                 # CAPA MODELO: acceso a Supabase, localStorage y reglas de negocio
│   │   ├── catalogoModelo.js   # Categorías, productos, búsqueda, stock, config, FAQ y reseñas
│   │   ├── carritoModelo.js    # Carrito local/remoto, fusión RPC, validación de stock y totales
│   │   ├── checkoutModelo.js   # Direcciones, datos fiscales, llamadas a Edge Functions TX
│   │   ├── validadorModelo.js  # Validaciones (nombre, correo, cédula, RUC, Luhn, tarjeta, envío)
│   │   └── tipos.js            # Constantes de configuración por defecto y mapa de estados
│   ├── controlador/            # CAPA CONTROLADOR: estado global (Context) y hooks reutilizables
│   │   ├── contextos.js        # Define ContextoCarrito y ContextoAutenticacion
│   │   ├── AuthContext.jsx     # ProveedorAutenticacion: sesión Supabase Auth y perfil
│   │   ├── CarritoContext.jsx  # ProveedorCarrito: sincronización, acciones y totales
│   │   ├── useAuth.js          # Hook useAutenticacion() para consumir AuthContext
│   │   ├── useCarrito.js       # Hook useCarrito() para consumir CarritoContext
│   │   ├── useCatalogo.js      # Hook de consulta, filtrado, búsqueda y ordenamiento
│   │   └── useCheckout.js      # Hook de formularios y confirmación transaccional
│   └── vista/                  # CAPA VISTA: interfaz JSX dividida en componentes y páginas
│       ├── componentes/        # Piezas reutilizables (Header, Footer, ProductCard, Toast, etc.)
│       └── paginas/            # Vistas completas asociadas a las rutas de App.jsx (12 páginas)
└── supabase/
    ├── migrations/             # 8 scripts SQL de tablas, RLS, RPCs y pg_cron (Core y TX)
    └── functions/              # 5 Edge Functions en TypeScript/Deno (pedidos y reseñas)
```

### Responsabilidad de cada capa

1. **Capa Modelo (`src/modelo/`)**: No sabe nada de React ni de JSX. Contiene funciones y objetos puros (`CarritoModelo`, `CheckoutModelo`, `obtenerProductos`, `validarCedulaEcuatoriana`, etc.) que hablan con Supabase (`supabaseCore` y `supabaseTx`), leen/escriben en `localStorage` y aplican reglas de negocio (IVA 15%, envío gratis desde `$50`, validación de cédula/RUC).
2. **Capa Controlador (`src/controlador/`)**: Usa hooks de React (`useState`, `useEffect`, `useCallback`, `useMemo`, `useContext`) para mantener el estado vivo de la aplicación y exponer acciones limpias a la interfaz. Incluye dos contextos globales (`AuthContext.jsx` y `CarritoContext.jsx`) y cuatro hooks (`useAutenticacion`, `useCarrito`, `useCatalogo`, `useCheckout`).
3. **Capa Vista (`src/vista/`)**: Renderiza HTML mediante JSX, captura eventos del usuario (`onClick`, `onChange`, `onSubmit`) y delega el trabajo a los hooks del controlador (con contadas excepciones documentadas en la sección 13, como `ContactoPage.jsx` y `RestablecerContrasenaPage.jsx`).

### Flujo de datos entre capas

```mermaid
flowchart LR
  U["Usuario en el navegador"] -->|"Clic / Escritura / Envío"| V["Vista (Páginas y Componentes JSX)"]
  V -->|"Llama acción de hook o contexto"| C["Controlador (useCatalogo, useCarrito, useCheckout, AuthContext)"]
  C -->|"Solicita datos o mutación"| M["Modelo (catalogoModelo, carritoModelo, checkoutModelo)"]
  M -->|"PostgREST / RPC / Auth / Edge Functions"| S["Supabase (Core y TX) o localStorage"]
  S -->|"JSON / Sesión / Error"| M
  M -->|"Datos normalizados"| C
  C -->|"Actualiza estado (useState) -> Re-render"| V
  V -->|"DOM actualizado"| U
```

---

## 4. Cómo arranca y funciona el sitio (recorrido de punta a punta)

### Arranque paso a paso

1. **Carga inicial del HTML (`index.html:1-17`)**: El servidor (Vite en desarrollo o Vercel en producción) entrega siempre `index.html`. Ese archivo define idioma `es`, metadatos y un único contenedor vacío `<div id="root"></div>` (`index.html:14`), seguido de `<script type="module" src="/src/main.jsx"></script>` (`index.html:15`).
2. **Montaje de React (`src/main.jsx:1-14`)**: El navegador ejecuta `main.jsx`. Allí `createRoot(document.getElementById('root')).render(...)` (`src/main.jsx:10-13`) toma el control del `<div id="root">` y monta el componente raíz `<Aplicacion />` envuelto en `<StrictMode>`.
3. **Envoltura de enrutador y contextos (`src/App.jsx:33-73`)**:
   - `<BrowserRouter>` (`src/App.jsx:35`) escucha la URL del navegador.
   - `<ProveedorAutenticacion>` (`src/App.jsx:36`) se monta, consulta `supabaseCore.auth.getSession()` y se suscribe a `onAuthStateChange` (`src/controlador/AuthContext.jsx:66-150`).
   - `<ProveedorCarrito>` (`src/App.jsx:37`) se monta dentro de la autenticación, carga la configuración de tienda (`iva_porcentaje`, `envio_gratis_desde`, `costo_envio`) y sincroniza los artículos del carrito según si `usuario` está autenticado o es invitado (`src/controlador/CarritoContext.jsx:26-107`).
4. **Esqueleto visual y rutas (`src/App.jsx:39-68`)**:
   - Se renderizan los elementos globales de accesibilidad: `<EnlaceSaltarContenido />`, `<AnunciadorAccesible />` y `<NotificacionCarrito />` (`src/App.jsx:39-41`).
   - Se dibuja `<Encabezado />` arriba, `<main id="main-content">` en el centro con `<Routes>` (que elige una sola página según la URL actual) y `<PieDePagina />` abajo (`src/App.jsx:45-67`).

---

### Flujo A: Ver el catálogo y filtrarlo

1. El usuario abre `/catalogo` (o busca desde la barra superior en `Encabezado`, que ejecuta `navigate('/catalogo?q=...')` en `src/vista/componentes/Header.jsx:47-55`).
2. `Routes` renderiza `<PaginaCatalogo />` (`src/App.jsx:51`).
3. `PaginaCatalogo` lee `?q=` y `?cat=` con `useSearchParams()` (`src/vista/paginas/CatalogoPage.jsx:20-22`) e invoca `useCatalogo()` (`src/vista/paginas/CatalogoPage.jsx:24-32`).
4. Al montar, `useCatalogo` lanza dos `useEffect`:
   - Uno pide las categorías a `obtenerCategorias()` (`src/controlador/useCatalogo.js:33-43`), que consulta `supabaseCore.from('categorias')` (`src/modelo/catalogoModelo.js:12-31`).
   - Otro observa el estado `filtros` y llama a `obtenerProductos(params)` (`src/controlador/useCatalogo.js:46-84`).
5. En `catalogoModelo.js:115-173`, `obtenerProductos` consulta `productos` activos en `supabaseCore` (uniendo `categorias` y `marcas`) y luego llama a `enriquecerProductosConStockYResenas` (`src/modelo/catalogoModelo.js:36-109`), que cruza los IDs con `supabaseTx.from('inventario')` para saber el `stock_disponible` real y con `supabaseCore.from('vista_resenas_agregados')` para las calificaciones.
6. Si el usuario cambia un radio de categoría (`cambiarCategoria` en `CatalogoPage.jsx:97-104`), cambia el selector de orden (`cambiarOrden` en `CatalogoPage.jsx:107-111`) o escribe un precio mínimo/máximo (con espera de 300 ms mediante `setTimeout` en `CatalogoPage.jsx:80-94`), se llama `actualizarFiltros(...)` en `useCatalogo.js:103-106`, lo que cambia `filtros`, dispara de nuevo el `useEffect`, actualiza `productos` con `setProductos(resultado)` y React vuelve a dibujar la grilla de `<TarjetaProducto />` (`CatalogoPage.jsx:273-277`).
7. Si hay un término `?q=` en la URL, `CatalogoPage.jsx:45-49` llama `buscar(terminoBusqueda)` → `buscarProductosPorTexto(termino)` (`catalogoModelo.js:179-238`), que primero busca sinónimos en `terminos_busqueda` y luego filtra `productos` con `.ilike`.

---

### Flujo B: Agregar un producto al carrito (invitado vs. autenticado y fusión)

1. El usuario hace clic en **"Agregar al carrito"** en `<TarjetaProducto />` (`src/vista/componentes/ProductCard.jsx:101-109`) o en **"Añadir al carrito"** en `<PaginaProductoDetalle />` (`src/vista/paginas/ProductoDetallePage.jsx:441-450`).
2. El manejador llama a `agregarAlCarrito(producto, cantidad)` obtenido desde `useCarrito()` (`src/controlador/CarritoContext.jsx:123-205`).
3. **Validación de stock y guardado según tipo de usuario**:
   - **Si es invitado** (`CarritoContext.jsx:149-190`): consulta el stock real en tiempo real mediante `CarritoModelo.obtenerStockProducto(producto.id)` (`src/modelo/carritoModelo.js:254-276`), que lee `supabaseTx.from('inventario')`. Suma la cantidad actual en `localStorage` (`tienda_perifericos_carrito_v2`); si supera el stock lanza un error; si alcanza, actualiza `localStorage` solo con `[{ producto_id, cantidad, seleccionado }]` y llama a `sincronizarYEnriquecer` para obtener precios, nombres y categoría actualizados desde `supabaseCore.from('productos')` (`src/modelo/carritoModelo.js:120-248`).
   - **Si está autenticado** (`CarritoContext.jsx:130-148`): llama a `CarritoModelo.agregarArticuloBD(usuario.id, producto.id, cantidad)` (`src/modelo/carritoModelo.js:285-325`), que valida stock en TX, verifica la cantidad actual en `supabaseCore.from('items_carrito')` y hace `upsert` en `items_carrito`. Luego recarga y enriquece la lista.
4. **Feedback visual y accesible**: `CarritoContext.jsx:140-148,181-194` actualiza `articulos`, `mensajeAccesible` (que lee `<AnunciadorAccesible />` para lectores de pantalla) y `notificacionVisual` (que muestra `<NotificacionCarrito />` durante 4,5 segundos). Al cambiar `articulos`, el `useMemo` de `totales` (`CarritoContext.jsx:390-392`) recalcula `cantidadTotal`, `subtotal`, `envio` e `impuestos`, actualizando el contador del carrito en `<Encabezado />`.
5. **Fusión al iniciar sesión**: Cuando el invitado inicia sesión o se registra (`AuthContext.jsx:156-270`), `usuario` cambia en `AuthContext`. Eso dispara `sincronizarCarrito` en `CarritoContext.jsx:46-95`, que lee `CarritoModelo.obtenerItemsLocales()`, invoca el RPC `supabaseCore.rpc('fusionar_carrito', { items: payload })` (`src/modelo/carritoModelo.js:98-112`, definido en SQL en `supabase/migrations/20261112000004_core_items_carrito_seleccionado_fusionar.sql:9-38`), borra `localStorage` y recarga los ítems desde `items_carrito`.

---

### Flujo C: Checkout y registro de un pedido

1. Desde `/carrito`, el usuario pulsa **"Proceder al checkout"** (`src/vista/paginas/CarritoPage.jsx:294-314`). Si no ha iniciado sesión, navega a `/login?redirect=/checkout`; si ya está autenticado, va a `/checkout`.
2. `<PaginaCheckout />` usa el hook `useCheckout()` (`src/vista/paginas/CheckoutPage.jsx:294-336`). Al montar, `useCheckout` carga en paralelo (`Promise.all`) direcciones y datos fiscales guardados desde `supabaseCore` (`src/controlador/useCheckout.js:73-118`, `src/modelo/checkoutModelo.js:102-129,230-255`).
3. El usuario selecciona o crea una dirección de Quito y un perfil fiscal (Cédula o RUC validados por `validarDireccionEnvio` y `validarDatosFiscales` en `src/modelo/validadorModelo.js:409-478`, y guardados atómicamente vía RPC `guardar_direccion` y `guardar_dato_fiscal` en `checkoutModelo.js:163-171,285-290`), e ingresa su tarjeta (formateo y detección de franquicia en `useCheckout.js:211-234`).
4. Al pulsar **"Confirmar pedido"** (`CheckoutPage.jsx:1128-1147`), se ejecuta `confirmarCompra` (`src/controlador/useCheckout.js:240-334`):
   - Valida que haya artículos seleccionados, dirección, datos fiscales y tarjeta válida (Luhn, fecha `MM/AA` y CVV en `validadorModelo.js:258-402`).
   - Llama a `CheckoutModelo.procesarPedidoTransaccional(...)` (`src/modelo/checkoutModelo.js:353-479`).
5. `procesarPedidoTransaccional` genera una `clave_idempotencia` y llama a `invocarFuncionTx('registrar-pedido', ...)` (`checkoutModelo.js:36-80,400-403`), enviando el JWT de sesión de Core en la cabecera `Authorization: Bearer <token>` a la Edge Function `supabase/functions/registrar-pedido/index.ts`.
6. En el servidor (`registrar-pedido/index.ts:44-280`):
   - Verifica el token con `coreClient.auth.getUser(token)`.
   - Re-consulta precios reales de `productos` y reglas de `configuracion_tienda` en Core (nunca confía en precios enviados por el navegador).
   - Llama con `service_role` al RPC transaccional `registrar_pedido` en Supabase TX (`registrar-pedido/index.ts:208`), que descuenta inventario y crea registros en `pedidos`, `detalles_pedido`, `pagos` e `historial_estados_pedido`. Si falta stock, devuelve HTTP `409`.
7. De vuelta en `useCheckout.js:311-316`, se eliminan del carrito solo los artículos comprados (`eliminarArticulosComprados`) y se guarda `setOrdenConfirmada(comprobante)`, haciendo que `PaginaCheckout` cambie de formulario a la pantalla de comprobante con botones para imprimir o descargar un `.html` (`CheckoutPage.jsx:346-526`).

---

## 5. REACT A FONDO (material de estudio)

Esta sección explica los conceptos clave de React usando código real de este proyecto.

### 5.1 ¿Qué es React y por qué el sitio es una SPA?

**Concepto**: React es una biblioteca de JavaScript para construir interfaces de usuario mediante piezas independientes llamadas **componentes**. Una **SPA** (*Single Page Application*, aplicación de una sola página) es un sitio web donde el servidor entrega **un único archivo HTML casi vacío** (`index.html`) y JavaScript se encarga de construir, actualizar y cambiar todas las pantallas dentro del navegador sin volver a pedir páginas HTML completas al servidor.

**En el proyecto**:
- `index.html:14-15` solo contiene `<div id="root"></div>` y el script `/src/main.jsx`.
- `src/main.jsx:10-13` llama a `createRoot(document.getElementById('root')).render(<StrictMode><Aplicacion /></StrictMode>)`. A partir de ese instante, React crea y modifica todo el contenido dentro de `#root` usando un **DOM virtual** (una representación ligera en memoria que React compara antes de tocar solo las partes necesarias del navegador).

**¿Qué pasaría si no se usara?** Con HTML/JS tradicional sin SPA, cada clic en "Catálogo", "Carrito" o "Mi Cuenta" descargaría un archivo `.html` nuevo desde el servidor, perdiendo el estado en memoria del navegador, recargando fuentes, CSS y scripts en cada pantalla, y obligando a manipular el DOM manualmente con `document.createElement` o `innerHTML`.

---

### 5.2 Componentes y JSX; props y flujo padre → hijo

**Concepto**: Un **componente** en React es una función de JavaScript cuyo nombre empieza con mayúscula y devuelve **JSX** (*JavaScript XML*, una sintaxis parecida a HTML que se escribe dentro de JavaScript y que Vite convierte en llamadas JavaScript). Los **props** (*properties*) son los parámetros que un componente padre pasa a un componente hijo para darle datos o configuración. El flujo normal de `props` es **unidireccional (padre → hijo)**: el hijo los lee, pero no los modifica directamente.

**En el proyecto**:
- **Componente de página (padre)**: `PaginaInicio` (`src/vista/paginas/LandingPage.jsx:22-91`) obtiene `productos` con `useCatalogo` y recorre la lista para renderizar varios hijos `<TarjetaProducto key={producto.id} producto={producto} />` (`LandingPage.jsx:88-90`). Aquí `producto` es una `prop` enviada del padre al hijo.
- **Componente reutilizable (hijo)**: `TarjetaProducto({ producto })` (`src/vista/componentes/ProductCard.jsx:17-128`) recibe `producto` desestructurado, calcula el descuento y renderiza la imagen, título, precio y botones. A su vez, `TarjetaProducto` actúa como padre de `<IconoPeriferico tipo={...} size={80} />` (`ProductCard.jsx:65`).
- **Ejemplo de prop de configuración**: `App.jsx:56` pasa `modoInicial="registro"` a `<PaginaLogin modoInicial="registro" />`, reutilizando la misma página para `/login` y `/registro`.

**¿Qué pasaría si no se usara?** Sin componentes reutilizables ni `props`, habría que copiar y pegar la estructura HTML de cada tarjeta de producto en `LandingPage.jsx`, `CatalogoPage.jsx`, etc. Cualquier cambio de diseño obligaría a editar decenas de lugares a mano.

---

### 5.3 Estado con `useState` y re-renderizado

**Concepto**: El **estado** (*state*) es la memoria interna de un componente que puede cambiar con el tiempo (por ejemplo, lo que escribe el usuario o si un menú está abierto). `useState(valorInicial)` devuelve un par `[valorActual, funcionSetter]`. Cada vez que se llama al `setter`, React **re-renderiza** el componente (vuelve a ejecutar su función) y actualiza únicamente lo que cambió en pantalla.

**En el proyecto**:
- En `src/vista/componentes/Header.jsx:21-22 (Encabezado)`:
  - `const [terminoBusqueda, setTerminoBusqueda] = useState('')` guarda el texto de la barra de búsqueda.
  - `const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false)` controla si el menú desplegable de usuario está visible (`Header.jsx:129-208`). Al hacer clic en el botón (`Header.jsx:117`), se llama `setMenuUsuarioAbierto(prev => !prev)` usando la forma funcional para invertir el valor anterior con seguridad.
- En `src/vista/componentes/ProductCard.jsx:20-22 (TarjetaProducto)`: `imagenFallo`, `agregando` y `errorLocal` son estados locales que solo afectan a esa tarjeta individual (si falla la foto de un teclado, solo ese teclado muestra su icono de respaldo).

**¿Qué pasaría si no se usara?** Si usáramos una variable normal `let menuAbierto = false`, al cambiarla a `true` React no se enteraría, no volvería a ejecutar `Encabezado()` y el menú jamás aparecería en pantalla; además, en el siguiente renderizado la variable local se reiniciaría a `false`.

---

### 5.4 `useEffect`, arreglo de dependencias, limpieza y bandera `activo`

**Concepto**: `useEffect(fn, dependencias)` sirve para sincronizar un componente con el mundo exterior después de pintar la interfaz: pedir datos a una API, suscribirse a eventos del navegador (`document.addEventListener`) o iniciar temporizadores (`setInterval`, `setTimeout`).
- **Arreglo vacío `[]`**: el efecto corre una sola vez cuando el componente aparece en pantalla (*montaje*) y su función de limpieza (*cleanup*) corre cuando desaparece (*desmontaje*).
- **Arreglo con valores `[a, b]`**: corre al montar y cada vez que `a` o `b` cambian; antes de volver a correr, ejecuta la limpieza del efecto anterior.
- **Limpieza y bandera `activo`**: en peticiones asíncronas (`fetch`/Supabase), el usuario puede cambiar de página antes de que responda el servidor. La bandera booleana `let activo = true` (que pasa a `false` en `return () => { activo = false }`) evita llamar a `setState` sobre una respuesta vieja o un componente ya desmontado (*race condition*).

**En el proyecto**:
1. **Dependencias vacías `[]` + evento global**: `src/vista/componentes/Header.jsx:36-44 (Encabezado)` registra `document.addEventListener('mousedown', cerrarMenuAlHacerClicFuera)` una sola vez al montar, y lo retira con `document.removeEventListener` en el `return`. Si no se limpiara, cada vez que `Encabezado` se desmontara y montara quedarían listeners huérfanos acumulándose en memoria y apuntando a funciones viejas.
2. **Dependencias vacías `[]` + bandera `activo`**: `src/controlador/CarritoContext.jsx:26-37 (ProveedorCarrito)` carga `obtenerConfiguracionTienda()` al montar; `src/vista/componentes/AmazonFeatureCards.jsx:19-33 (TarjetasDestacadas)` carga las categorías destacadas; `src/controlador/useCatalogo.js:33-43` carga todas las categorías.
3. **Dependencias con valores + bandera `activo`**: `src/controlador/useCatalogo.js:46-84` depende de `[filtros]`. Si el usuario hace clic rápido en dos categorías seguidas, el cleanup pone `activo = false` en la primera petición para que, aunque llegue más tarde por red, no sobrescriba los resultados de la segunda categoría.
4. **Limpieza de temporizadores (`setInterval` / `setTimeout`)**: `src/vista/paginas/SeguimientoPage.jsx:78-96` usa `clearInterval(intervalo)` para detener el polling de 10 segundos cuando el pedido se entrega o el usuario sale de la página; `src/vista/paginas/CatalogoPage.jsx:80-94` usa `clearTimeout(timer)` para el debounce de 300 ms en los precios.

**¿Qué pasaría si no se usara?** Sin `useEffect`, pedir datos directamente en el cuerpo del componente dispararía peticiones HTTP en bucle infinito en cada re-renderizado. Sin limpiar `mousedown` o `setInterval`, habría fugas de memoria y peticiones de fondo infinitas aunque el usuario ya esté en otra página. Sin `activo = false`, una respuesta lenta de red mostraría productos de un filtro antiguo encima del filtro nuevo.

---

### 5.5 `useCallback` y `useMemo`

**Concepto**: En JavaScript, cada vez que una función componente se vuelve a ejecutar (re-render), todas las funciones y objetos declarados dentro se crean de nuevo con una referencia en memoria distinta.
- `useCallback(fn, deps)` memoriza la **misma referencia de una función** mientras no cambien sus dependencias.
- `useMemo(() => valor, deps)` memoriza el **resultado de un cálculo** (o la referencia de un objeto) mientras no cambien sus dependencias.

**En el proyecto**:
- `src/controlador/CarritoContext.jsx:390-392 (ProveedorCarrito)`:
  ```js
  const totales = useMemo(() => {
    return CarritoModelo.calcularTotales(articulos, configuracion)
  }, [articulos, configuracion])
  ```
  Evita recalcular el subtotal, IVA y envío en cada renderizado si `ProveedorCarrito` se vuelve a pintar por otro estado (por ejemplo al cambiar `notificacionVisual` o `mensajeAccesible` al mostrar/cerrar un toast).
- `src/controlador/CarritoContext.jsx:46-95 (sincronizarCarrito)` y `src/controlador/useCatalogo.js:89-118 (buscar, actualizarFiltros, resetearFiltros)`: usan `useCallback` porque esas funciones aparecen en el arreglo de dependencias de otros `useEffect` (por ejemplo, `CarritoContext.jsx:97-107` depende de `[sincronizarCarrito]`, y `CatalogoPage.jsx:45-70` depende de `[terminoBusqueda, buscar]` y `[resetearFiltros]`).
- `src/controlador/useCatalogo.js:19-27`: `useMemo` fija `configuracionInicial` una sola vez para no recrear el objeto inicial en cada render.

**¿Qué pasaría si no se usara?** Si `sincronizarCarrito` en `CarritoContext.jsx` o `resetearFiltros` en `useCatalogo.js` no usaran `useCallback`, cada renderizado crearía una función nueva, el `useEffect` que depende de ella detectaría un "cambio", volvería a ejecutarse, actualizaría el estado, provocaría otro renderizado y causaría un **bucle infinito de consultas a Supabase**.

---

### 5.6 `useRef`

**Concepto**: `useRef(valorInicial)` crea un contenedor mutable (`{ current: valorInicial }`) que **sobrevive entre renderizados sin provocar un nuevo render cuando cambia `.current`**. Tiene dos usos principales: acceder directamente a un nodo real del DOM (por ejemplo, para mover el foco) y guardar banderas o datos internos que no afectan lo que se dibuja.

**En el proyecto**:
1. **Referencia al DOM y accesibilidad**: `src/vista/componentes/Header.jsx:23-24,31,38,110,116 (Encabezado)`:
   - `referenciaMenuUsuario` se conecta al `<div className="nav-user-widget-wrapper">` (`Header.jsx:110`) para comprobar con `.contains(evento.target)` (`Header.jsx:38`) si un clic ocurrió fuera del menú y cerrarlo.
   - `referenciaBotonUsuario` se conecta al `<button>` que abre el menú (`Header.jsx:116`) para devolverle el foco con `referenciaBotonUsuario.current?.focus()` cuando el usuario presiona `Escape` (`Header.jsx:27-33`).
2. **Bandera sin re-render**: `src/vista/paginas/CatalogoPage.jsx:42,81-84 (PaginaCatalogo)` usa `const primerRender = useRef(true)` para saltarse la primera ejecución del `useEffect` de debounce de precios al abrir la página.

**¿Qué pasaría si no se usara?** Usar `document.querySelector` rompería la encapsulación de React; y usar `useState` para `primerRender` dispararía un re-renderizado innecesario al cambiar de `true` a `false`. Sin `referenciaBotonUsuario`, al cerrar el menú con `Escape` el usuario de teclado perdería su posición de foco en la página.

---

### 5.7 Context API (evitar *prop drilling*)

**Concepto**: Cuando muchos componentes en distintas partes de la aplicación necesitan los mismos datos (como el usuario actual o el carrito), pasarlos por `props` de padre a hijo a nieto a bisnieto (*prop drilling*) vuelve el código difícil de mantener. **Context API** crea un canal global (`createContext`), un componente **Proveedor** que envuelve la aplicación y hooks con `useContext` para leer ese canal desde cualquier nivel.

**En el proyecto**:
- **Canales**: `src/controlador/contextos.js:7-8` define `ContextoCarrito` y `ContextoAutenticacion`.
- **Proveedores**: `src/controlador/AuthContext.jsx:30-414 (ProveedorAutenticacion)` y `src/controlador/CarritoContext.jsx:15-424 (ProveedorCarrito)` envuelven toda la aplicación en `src/App.jsx:36-37`.
- **Consumidores**: `src/controlador/useAuth.js:8-15 (useAutenticacion)` y `src/controlador/useCarrito.js:8-15 (useCarrito)` llaman a `useContext(...)` y lanzan un error descriptivo si alguien intenta usarlos fuera del proveedor.

```text
<BrowserRouter>                          (src/App.jsx:35)
  └── <ProveedorAutenticacion>           (src/App.jsx:36 -> expone usuario, iniciarSesion, etc.)
        └── <ProveedorCarrito>           (src/App.jsx:37 -> consume useAutenticacion; expone articulos, totales, agregarAlCarrito...)
              ├── <EnlaceSaltarContenido />
              ├── <AnunciadorAccesible />   (consume useCarrito -> mensajeAccesible)
              ├── <NotificacionCarrito />   (consume useCarrito -> notificacionVisual)
              └── <div className="app-shell">
                    ├── <Encabezado />      (consume useCarrito + useAutenticacion)
                    ├── <main><Routes>...</Routes></main>
                    │     └── Páginas y <TarjetaProducto /> (consumen useCarrito / useAutenticacion)
                    └── <PieDePagina />
```

**¿Qué pasaría si no se usara?** `App.jsx` tendría que guardar `usuario` y `articulos` y pasarlos manualmente por `props` a `Encabezado`, a todas las páginas (`PaginaInicio`, `PaginaCatalogo`, `PaginaCarrito`, `PaginaCheckout`, etc.), y `PaginaCatalogo` tendría que reenviar `agregarAlCarrito` a cada `TarjetaProducto` aunque `PaginaCatalogo` ni siquiera use esa función directamente.

---

### 5.8 Hooks personalizados

**Concepto**: Un **hook personalizado** (*custom hook*) es una función cuyo nombre empieza con `use` y que agrupa varios hooks estándar de React (`useState`, `useEffect`, `useCallback`, etc.) para encapsular una lógica compleja y reutilizarla en distintos componentes manteniendo las vistas limpias.

**En el proyecto**:
- `useCatalogo` (`src/controlador/useCatalogo.js:10-130`): encapsula productos, categorías, carga, error, filtros, búsqueda y ordenamiento. Se usa tanto en `LandingPage.jsx:24` (solo 6 productos) como en `CatalogoPage.jsx:24-32` (catálogo completo con filtros).
- `useCheckout` (`src/controlador/useCheckout.js:22-379`): agrupa 15+ estados (direcciones, datos fiscales, tarjeta, errores de cada sección, carga, procesamiento, orden confirmada), carga inicial con `Promise.all` y la validación + envío transaccional en `confirmarCompra`. Gracias a esto, `CheckoutPage.jsx` se dedica casi por completo a mostrar la interfaz.
- `useAutenticacion` (`src/controlador/useAuth.js:8-15`) y `useCarrito` (`src/controlador/useCarrito.js:8-15`): simplifican el acceso a los contextos y garantizan la validación de uso dentro de su proveedor.

**¿Qué pasaría si no se usara?** Toda la lógica de consultas, validaciones, formateo de tarjeta y estados de error viviría mezclada dentro de `CatalogoPage.jsx` y `CheckoutPage.jsx`, creando archivos enormes, difíciles de leer y con código duplicado entre `LandingPage` y `CatalogoPage`.

---

### 5.9 Renderizado condicional y listas con `.map()` + `key`

**Concepto**:
- **Renderizado condicional**: decidir en JSX qué mostrar según una condición usando ternarios (`cond ? A : B`) o el operador `&&` (`cond && A`).
- **Listas con `.map()` y `key`**: transformar un arreglo de datos en un arreglo de elementos JSX. Cada elemento debe llevar una prop especial `key` única y estable para que React sepa qué ítem se agregó, borró o movió sin destruir los demás.

**En el proyecto**:
- **Condicional múltiple**: `src/vista/paginas/CatalogoPage.jsx:257-278 (PaginaCatalogo)` evalúa `cargando ? (...) : error ? (...) : productos.length === 0 ? (...) : (<div className="products-grid">...</div>)`.
- **Cortocircuito `&&`**: `src/vista/componentes/Header.jsx:129` muestra `.nav-flyout-menu` solo cuando `menuUsuarioAbierto && (...)`; `src/vista/componentes/Toast.jsx:16` devuelve `null` si `!notificacionVisual`.
- **Listas con `key` de ID único**: `LandingPage.jsx:88-90` (`key={producto.id}`), `CatalogoPage.jsx:274-276` (`key={producto.id}`), `CarritoPage.jsx:115-124` (`key={articulo.id}`), `AmazonFeatureCards.jsx:45-46` (`key={cat.id}`).
- *(Nota: en algunas listas estáticas o sin ID garantizado se usa el índice `indice` o `idx`, como en `LandingPage.jsx:191`, `CarritoPage.jsx:54`, `ProductoDetallePage.jsx:379` y `SeguimientoPage.jsx:235`.)*

**¿Qué pasaría si no se usara?** Sin renderizado condicional el usuario vería errores vacíos o el checkout y el comprobante al mismo tiempo. Sin `key` única, React emitiría advertencias en consola y podría mezclar el estado local (como `imagenFallo` o `agregando`) de una tarjeta de producto con otra al filtrar o eliminar elementos.

---

### 5.10 Eventos y formularios controlados

**Concepto**: En un **formulario controlado**, React es la "única fuente de verdad" del input: el atributo `value` lee un estado de React y el evento `onChange` actualiza ese estado en cada pulsación. Al enviar (`onSubmit`), se llama a `evento.preventDefault()` para evitar que el navegador recargue la página como haría un formulario HTML clásico.

**En el proyecto**:
- **Barra de búsqueda**: `src/vista/componentes/Header.jsx:47-55,84-96 (Encabezado)` enlaza `value={terminoBusqueda}` y `onChange={(e) => setTerminoBusqueda(e.target.value)}`; al enviar ejecuta `evento.preventDefault()` y navega con `navigate(...)`.
- **Campos de tarjeta con formateo en vivo**: `src/vista/paginas/CheckoutPage.jsx:981-990` conecta el input `#card-number` a `datosTarjeta.numero` y `actualizarCampoTarjeta('numero', e.target.value)`, de modo que `useCheckout.js:214-219` inserta espacios automáticamente mientras el usuario escribe y detecta si es Visa, Mastercard, Amex o Diners.
- **Formularios de login, registro, contacto y cuenta**: `LoginPage.jsx:61-158`, `ContactoPage.jsx:29-87`, `CuentaPage.jsx:146-297`.

**¿Qué pasaría si no se usara?** Sin `evento.preventDefault()`, al pulsar Enter o Enviar el navegador recargaría toda la SPA y borraría la memoria de la aplicación. Sin inputs controlados, no se podría formatear el número de tarjeta ni limpiar mensajes de error en tiempo real mientras se escribe.

---

### 5.11 `StrictMode`

**Concepto**: `<StrictMode>` es un envoltorio exclusivo del **modo desarrollo** (no tiene efecto en `npm run build` / producción). En desarrollo, React monta, desmonta y vuelve a montar los componentes y ejecuta dos veces ciertos hooks (`useEffect`, inicializadores de `useState`) a propósito para detectar efectos secundarios impuros o limpiezas faltantes.

**En el proyecto**:
- Activado en `src/main.jsx:11-13`:
  ```jsx
  <StrictMode>
    <Aplicacion />
  </StrictMode>
  ```
- Por eso el proyecto implementa funciones de limpieza (`return () => { activo = false }` o `unsubscribe()` o `removeEventListener`) en todos sus `useEffect` (ej. `AuthContext.jsx:146-149`, `CarritoContext.jsx:34-36,104-106`, `Header.jsx:43`, `useCatalogo.js:42,83`).

**¿Qué pasaría si no se usara?** Un error sutil —como olvidar `document.removeEventListener` en `Header.jsx:43` o no cancelar `setInterval` en `SeguimientoPage.jsx:95`— podría pasar desapercibido durante las pruebas en local y provocar bugs difíciles de rastrear cuando el usuario navega mucho tiempo en producción.

---

### 5.12 Llamadas asíncronas desde componentes (carga, error y datos)

**Concepto**: Consultar una base de datos toma tiempo. El patrón estándar en React mantiene tres estados separados para cada petición: `datos` (resultado), `cargando` (booleano para mostrar spinner) y `error` (texto si algo falla).

**En el proyecto**:
- `src/controlador/useCatalogo.js:12-15,57-81`: maneja `[productos, cargando, error]`; `CatalogoPage.jsx:257-278` muestra el spinner mientras `cargando` es `true`, una alerta con `role="alert"` si hay `error`, un mensaje de vacío si `productos.length === 0`, o las tarjetas si hay datos.
- `src/vista/paginas/ProductoDetallePage.jsx:25-54,88-132`: separa incluso la carga del producto (`cargando`, `error`, `producto`) de la carga de sus reseñas (`cargandoResenas`, `resenasData`) y de la verificación de compra (`verificandoCompra`, `comproProducto`), para que la ficha técnica pueda verse aunque las reseñas tarden un poco más.

**¿Qué pasaría si no se usara?** Si no existiera estado `cargando`, el usuario vería "No se encontraron periféricos" durante unos segundos antes de que lleguen los datos de Supabase. Sin estado `error`, cualquier fallo de red dejaría la pantalla en blanco o girando infinitamente.

---

### 5.13 Accesibilidad en React

**Concepto**: La accesibilidad web permite que personas que usan teclado o lectores de pantalla naveguen y compren sin barreras. En una SPA es crítica porque al cambiar de vista no hay recarga de página que avise al lector de pantalla.

**En el proyecto**:
- **`<EnlaceSaltarContenido />`** (`src/vista/componentes/SkipLink.jsx:7-13`, `src/App.jsx:39,48`): enlace oculto `.skip-link` (`src/index.css:106-126`) que aparece al recibir foco con `Tab` y salta directo a `<main id="main-content" tabIndex="-1">`.
- **`<AnunciadorAccesible />`** (`src/vista/componentes/LiveAnnouncer.jsx:12-25`, `src/App.jsx:40`): región invisible `.sr-only` con `role="status"`, `aria-live="polite"` y `aria-atomic="true"` que lee en voz alta cambios del carrito (`mensajeAccesible` desde `CarritoContext`).
- **`<NotificacionCarrito />`** (`src/vista/componentes/Toast.jsx:13-48`): usa `role="alert"` y `aria-live="assertive"` para avisar visual y auditivamente al agregar un producto.
- **Atributos ARIA dinámicos y gestión de foco**:
  - `aria-expanded={menuUsuarioAbierto}` y tecla `Escape` devolviendo el foco al botón en `Header.jsx:27-33,118`.
  - `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls` y `role="tabpanel"` en `CuentaPage.jsx:347-406` y `LoginPage.jsx:174-195`.
  - `role="dialog"` y `aria-modal="true"` en el modal de reseñas (`CuentaPage.jsx:946-951`).
  - `aria-label` descriptivos en botones de carrito (`ProductCard.jsx:106`, `Header.jsx:221`), barras de progreso (`ProductoDetallePage.jsx:549-554`) y `@media (prefers-reduced-motion: reduce)` en `src/App.css:2475`.

**¿Qué pasaría si no se usara?** Quienes navegan solo con teclado tendrían que tabular por todo el encabezado en cada página, los lectores de pantalla no anunciarían cuando se agrega un producto o falla un campo, y el menú de usuario no podría cerrarse ni recuperar foco con `Escape`.

---

### 5.14 Reglas de los hooks y `eslint-plugin-react-hooks`

**Concepto**: React identifica los hooks por el **orden exacto** en que se llaman en cada renderizado. Por eso existen dos reglas obligatorias:
1. Solo llamar hooks en el **nivel superior** de la función (nunca dentro de `if`, `for` o callbacks).
2. Solo llamar hooks desde componentes React o hooks personalizados.
Además, `eslint-plugin-react-hooks` verifica que las dependencias de `useEffect`, `useCallback` y `useMemo` estén completas (`react-hooks/exhaustive-deps`) y, en su versión v7 (`reactHooks.configs.flat.recommended` en `eslint.config.js:17`), vigila que no se llame a `setState` de forma síncrona dentro de un `useEffect`.

**En el proyecto**:
- **Por qué existe `// eslint-disable-next-line react-hooks/exhaustive-deps`** en `src/controlador/useCatalogo.js:26`:
  ```js
  const configuracionInicial = useMemo(() => ({
    categoria_id: null,
    ...
    ...filtrosIniciales
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])
  ```
  ESLint exige incluir `filtrosIniciales` en el arreglo `[]`. Sin embargo, `LandingPage.jsx:24` llama `useCatalogo({ limite: 6 })` pasando un objeto literal nuevo en cada render. Si se incluyera `filtrosIniciales`, `useMemo` se invalidaría siempre y perdería su propósito de fijar el valor inicial una sola vez. Por eso se deshabilita la regla solo en esa línea con comentario explicativo (`useCatalogo.js:17-18`).
- **Por qué aparece `queueMicrotask`** en `src/controlador/CarritoContext.jsx:99` y `src/vista/paginas/ProductoDetallePage.jsx:60,75`: las reglas recomendadas de `eslint-plugin-react-hooks` v7 marcan error si un `useEffect` llama síncronamente a un `setState` (por ejemplo, `setCargando(true)` o `setVerificandoCompra(true)` al inicio del efecto). Diferirlo con `queueMicrotask(...)` evita renderizados síncronos en cascada y cumple la regla del linter.

**¿Qué pasaría si no se usara?** Romper las reglas de hooks desincronizaría los `useState` entre renderizados causando fallos graves en tiempo de ejecución; y quitar el `eslint-disable-next-line` sin refactorizar haría fallar `npm run lint`.

---

## 6. VITE A FONDO

### Qué es Vite y por qué se usa
**Vite** (`^8.3.5`, `package.json:27`) es la herramienta de construcción (*build tool*) y servidor de desarrollo moderno del proyecto.

En herramientas más antiguas (como *Create React App* o *Webpack*), cada vez que arrancaba el proyecto había que leer y empaquetar todos los archivos JavaScript en un gran archivo antes de abrir la página. Cuando el proyecto crecía, arrancar tardaba decenas de segundos. **Vite** resuelve esto separando dos modos de trabajo:
- **En desarrollo (`npm run dev`)**: no empaqueta todo al inicio. Entrega los archivos directamente como **módulos ES nativos** (`<script type="module">`) y transforma solo el archivo que el navegador pide en ese instante.
- **En producción (`npm run build`)**: empaqueta, minifica (elimina espacios y acorta nombres) y divide el código en bloques optimizados para que cargue rápido en Vercel. Vite 8 usa internamente **Rolldown** como empaquetador (evidenciado en `dist/assets/rolldown-runtime-WkwZ5CU-.js`).

### Scripts de `package.json:6-11`
- `"dev": "vite"` → levanta el servidor local de desarrollo (por defecto en el puerto 5173) con recarga instantánea (HMR).
- `"build": "vite build"` → compila JSX, aplica *tree-shaking* (elimina código muerto no importado) y genera la carpeta `dist/` lista para subir a producción.
- `"lint": "eslint ."` → ejecuta el análisis estático de ESLint sobre todo el repositorio (ignorando `dist/` según `eslint.config.js:12`).
- `"preview": "vite preview"` → levanta un servidor local sirviendo exactamente la carpeta `dist/` ya compilada, para comprobar el resultado final antes de desplegar.

### `index.html` en la raíz y `@vitejs/plugin-react`
- A diferencia de plantillas antiguas donde `index.html` estaba dentro de `public/`, en Vite `index.html` vive en la **raíz del proyecto** (`index.html:1-17`) porque Vite lo trata como el punto de entrada principal del grafo de dependencias.
- La línea `index.html:15` declara `<script type="module" src="/src/main.jsx"></script>`: el navegador solicita `main.jsx` como módulo JavaScript estándar y Vite intercepta esa petición para transformar los archivos `.jsx` al vuelo.
- En `vite.config.js:1,9`, la opción `plugins: [react()]` activa `@vitejs/plugin-react` (`^6.1.2`, `package.json:22`), que cumple dos funciones esenciales:
  1. **Transformación de JSX**: convierte etiquetas como `<Aplicacion />` o `<TarjetaProducto />` en llamadas JavaScript que el navegador entiende.
  2. **Fast Refresh / HMR (*Hot Module Replacement*)**: en desarrollo inyecta `/@react-refresh`; cuando editas y guardas un componente (por ejemplo un texto en `HeroBanner.jsx`), Vite envía solo ese módulo cambiado al navegador y React actualiza ese componente **sin recargar la pestaña y sin perder el estado actual** (no se borra lo escrito en el buscador ni se reinician los estados de formulario).

### Variables de entorno `import.meta.env` y el prefijo `VITE_`
`src/config/supabaseClient.js:9-27` lee la configuración de los dos proyectos de Supabase mediante el objeto especial de Vite `import.meta.env`:
```js
const env = import.meta.env || {}
const coreUrl = env.VITE_CORE_SUPABASE_URL || env.VITE_SUPABASE_URL
const coreKey = env.VITE_CORE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY
const txUrl = env.VITE_TX_SUPABASE_URL
const txKey = env.VITE_TX_SUPABASE_ANON_KEY
```
- **Por qué existe el prefijo `VITE_`**: por seguridad, Vite ignora cualquier variable de entorno del sistema o de `.env.local` que **no** empiece por `VITE_`, impidiendo que un desarrollador exponga por error credenciales privadas de servidor al código del navegador.
- **Implicación de seguridad real**: durante `vite build`, Vite sustituye `import.meta.env.VITE_*` por su **texto literal** dentro de los archivos JavaScript generados en `dist/assets/`. Por lo tanto, **cualquier visitante puede abrir DevTools y leer `VITE_CORE_SUPABASE_URL`, `VITE_TX_SUPABASE_URL` y ambas `ANON_KEY`**. Esto es aceptable **únicamente** porque la clave `anon` de Supabase está diseñada para ser pública en navegadores; el control de acceso real lo garantizan las políticas **RLS** en Postgres y la verificación de **JWT** en las Edge Functions, donde vive la clave privada `SUPABASE_SERVICE_ROLE_KEY` (sin prefijo `VITE_`, nunca enviada al cliente).

### `manualChunks` y contenido real de `dist/`
Por defecto, una aplicación mediana genera un solo archivo `.js` enorme. Si el equipo cambia una sola línea en `FaqPage.jsx`, el usuario tendría que volver a descargar todo React y todo Supabase. Para evitarlo, `vite.config.js:10-21` configura `manualChunks`:
```js
build: {
  rollupOptions: {
    output: {
      manualChunks(id) {
        if (id.includes('node_modules')) {
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('react')) return 'vendor'
        }
      }
    }
  }
}
```
Esta función separa las librerías pesadas en archivos (*chunks*) distintos con hash de contenido en el nombre:
- `dist/index.html` (`1,161` bytes): es el `index.html` compilado por Vite. Cambia `/src/main.jsx` por `<script type="module" crossorigin src="/assets/index-ovdNV6RV.js"></script>`, añade `<link rel="modulepreload">` para descargar en paralelo `rolldown-runtime`, `vendor` y `supabase`, y enlaza la hoja CSS minificada (`dist/index.html:12-16`).
- `dist/assets/vendor-8AhHaq_r.js` (`257,117` bytes): agrupa `react`, `react-dom`, `react-router-dom` y dependencias de `node_modules` cuya ruta contiene `react`.
- `dist/assets/supabase-Bwm3Z89P.js` (`214,389` bytes): agrupa `@supabase/supabase-js` y sus submódulos.
- `dist/assets/index-ovdNV6RV.js` (`202,311` bytes): contiene el código propio de la tienda (`src/`).
- `dist/assets/rolldown-runtime-WkwZ5CU-.js` (`599` bytes): runtime de módulos generado por Rolldown (Vite 8).
- `dist/assets/index--qjhHUIK.css` (`83,852` bytes): une y minifica `src/index.css` y `src/App.css`.
- `dist/img/productos/*.webp`: las 50 imágenes estáticas de productos copiadas sin transformar desde `public/img/productos/`.

---

## 7. REACT ROUTER A FONDO

El proyecto utiliza `react-router-dom` (`^7.18.5`, `package.json:16`) para simular múltiples páginas dentro de una única aplicación SPA (`src/App.jsx:6,35,49-63`).

### Tabla completa de rutas (`src/App.jsx:49-63 (Aplicacion)`)

| URL | Componente | Qué muestra | Observaciones |
| :--- | :--- | :--- | :--- |
| `/` | `PaginaInicio` (`src/vista/paginas/LandingPage.jsx:22`) | Banner principal, categorías destacadas, 6 productos, llamado a login/cuenta, garantías y 3 FAQ | Ruta raíz de aterrizaje |
| `/catalogo` | `PaginaCatalogo` (`src/vista/paginas/CatalogoPage.jsx:18`) | Catálogo completo con barra lateral de filtros, contador y ordenamiento | Lee query params `?q=` (búsqueda) y `?cat=` (slug o nombre de categoría) |
| `/producto/:id` | `PaginaProductoDetalle` (`src/vista/paginas/ProductoDetallePage.jsx:19`) | Ficha técnica, stock, selector de cantidad, compra rápida y reseñas | Parámetro dinámico `:id` leído con `useParams()`; soporta hash `#resenas` |
| `/carrito` | `PaginaCarrito` (`src/vista/paginas/CarritoPage.jsx:19`) | Lista de artículos, checkboxes de selección parcial, cantidades, avisos de stock y totales | Conecta directamente con `useCarrito()` |
| `/checkout` | `PaginaCheckout` (`src/vista/paginas/CheckoutPage.jsx:17`) | Pasos de dirección Quito, datos fiscales, tarjeta y comprobante final | Redirige a `/login?redirect=/checkout` si no está autenticado |
| `/login` | `PaginaLogin` (`src/vista/paginas/LoginPage.jsx:18`) | Formulario de inicio de sesión (y pestañas de registro/recuperación) | Soporta `?redirect=...` y `?mode=register\|registro\|recuperar\|reset` |
| `/registro` | `PaginaLogin` (`src/vista/paginas/LoginPage.jsx:18`) | Formulario de creación de cuenta | Reutiliza `PaginaLogin` pasando la prop `modoInicial="registro"` (`src/App.jsx:56`) |
| `/restablecer-contrasena` | `PaginaRestablecerContrasena` (`src/vista/paginas/RestablecerContrasenaPage.jsx:16`) | Cambio de contraseña desde enlace de correo | Lee tokens de recuperación en hash o query de Supabase Auth |
| `/seguimiento` | `PaginaSeguimiento` (`src/vista/paginas/SeguimientoPage.jsx:17`) | Línea de tiempo del pedido y polling automático de estado | Lee `?orden=ORD-...`; muestra aviso de login a invitados |
| `/faq` | `PaginaPreguntasFrecuentes` (`src/vista/paginas/FaqPage.jsx:16`) | Acordeón completo de preguntas frecuentes | Lee datos desde `preguntas_frecuentes` en Core |
| `/contacto` | `PaginaContacto` (`src/vista/paginas/ContactoPage.jsx:17`) | Formulario de soporte e información de canales | Inserta mensajes en `mensajes_contacto` de Core |
| `/cuenta` | `PaginaCuenta` (`src/vista/paginas/CuentaPage.jsx:27`) | 4 pestañas: pedidos, direcciones, datos fiscales y perfil/seguridad | Soporta hash `#pedidos`, `#direcciones`, `#fiscales`, `#seguridad` (`CuentaPage.jsx:33-39`) |
| `*` | `PaginaNoEncontrada` (`src/vista/paginas/NoEncontradaPage.jsx:10`) | Página de Error 404 con botones a catálogo e inicio | Ruta comodín que captura cualquier URL inexistente |

### Cómo funciona la navegación sin recargar la página

1. **`BrowserRouter` (`src/App.jsx:35`)**: envuelve toda la aplicación y conecta React con la *History API* del navegador (`window.history.pushState` y evento `popstate`). Cuando la URL cambia, `BrowserRouter` avisa a React en memoria sin pedir una nueva página HTML al servidor. Por eso `<Encabezado />` y `<PieDePagina />` (`src/App.jsx:45,67`) permanecen montados todo el tiempo y el estado de `ProveedorAutenticacion` y `ProveedorCarrito` nunca se pierde al cambiar de pantalla.
2. **`Routes` y `Route` (`src/App.jsx:49-63`)**: `<Routes>` lee la URL actual y elige únicamente el `<Route>` que coincide, montando su elemento dentro de `<main id="main-content">`. Si ninguna ruta coincide, cae en `<Route path="*" element={<PaginaNoEncontrada />} />` (`src/App.jsx:62`).
3. **`Link` vs. `<a>`**:
   - Una etiqueta HTML clásica `<a href="/catalogo">` le ordena al navegador descartar toda la página actual, descargar de nuevo `index.html`, reiniciar React y volver a consultar la sesión.
   - `<Link to="/catalogo">` (`src/vista/componentes/Header.jsx:66`, `src/vista/componentes/ProductCard.jsx:75,112`) cancela la recarga del navegador, actualiza la barra de direcciones vía `BrowserRouter` y cambia solo el componente de `<main>`.
   - Las únicas etiquetas `<a>` en las vistas son saltos internos dentro de la misma pantalla: `<a href="#main-content">` (`src/vista/componentes/SkipLink.jsx:9`) y `<a href="#resenas">` (`src/vista/paginas/ProductoDetallePage.jsx:331`).
4. **`NavLink` e `isActive` (`src/vista/componentes/Header.jsx:244-312 (Encabezado)`)**: funciona igual que `<Link>`, pero recibe información de si su ruta coincide con la URL actual. En la barra de navegación superior usa:
   ```jsx
   <NavLink to="/" className={({ isActive }) => `sub-link ${isActive ? 'active' : ''}`} end>
   ```
   La prop `end` (`Header.jsx:247`) exige coincidencia exacta con `/`; sin `end`, el enlace "Inicio" se marcaría como activo en `/catalogo`, `/carrito`, etc., porque todas empiezan por `/`.
5. **`useNavigate` (navegación programática)**: permite cambiar de ruta desde una función JavaScript tras validar un formulario o completar una acción:
   - `src/vista/componentes/Header.jsx:25,54 (ejecutarBusqueda)` envía la barra de búsqueda hacia `/catalogo?q=...`.
   - `src/vista/paginas/CarritoPage.jsx:37,298-303` redirige a `/checkout` si hay sesión o a `/login?redirect=/checkout` si es invitado.
   - `src/vista/paginas/LoginPage.jsx:21,82,129` redirige tras iniciar sesión o registrarse al destino indicado en `?redirect=`.
   - `src/vista/paginas/CheckoutPage.jsx:19,341,493` redirige a `/login` si falta sesión o navega a `/seguimiento?orden=...` desde el comprobante.

### Parámetros de URL, *query strings* y *hash*
- **Parámetro de ruta (`:id`)**: `<Route path="/producto/:id" ... />` (`src/App.jsx:52`) captura el número de producto de la URL y `ProductoDetallePage.jsx:20` lo lee con `const { id } = useParams()`.
- **Query strings (`?clave=valor`)**: se leen y actualizan con `useSearchParams()`:
  - `?q=` y `?cat=` en `src/vista/paginas/CatalogoPage.jsx:20-22` (filtros compartibles por URL).
  - `?redirect=` y `?mode=` en `src/vista/paginas/LoginPage.jsx:19-29`.
  - `?orden=` en `src/vista/paginas/SeguimientoPage.jsx:19-20`.
- **Hash (`#seccion`)**: `Header.jsx:153,158` enlaza directamente a `/cuenta#direcciones` y `/cuenta#fiscales`. `PaginaCuenta` lee `useLocation().hash` (`src/vista/paginas/CuentaPage.jsx:30,33-39`) para abrir la pestaña correcta al entrar.

### Por qué `vercel.json` necesita `rewrites` (`vercel.json:3-8`)
Cuando un usuario entra a `https://sitio.vercel.app/` y navega haciendo clic hasta `/catalogo`, todo ocurre dentro del navegador y funciona sin pedir ayuda al servidor. Sin embargo, si el usuario presiona **F5 (recargar)** estando en `/catalogo`, o abre directamente `/producto/5`, el navegador pide al servidor de Vercel un archivo en la ruta `/catalogo`. En la carpeta `dist/` **no existe** ninguna carpeta `/catalogo`, solo existe `dist/index.html`.

Sin configuración adicional, Vercel respondería **404 Not Found**. Por eso `vercel.json:3-8` define:
```json
"rewrites": [
  {
    "source": "/((?!assets/|img/|favicon\\.svg|.*\\..*).*)",
    "destination": "/index.html"
  }
]
```
Esta expresión regular indica a Vercel que, salvo archivos reales con extensión (`.*\\..*`), recursos en `/assets/`, imágenes en `/img/` o `/favicon.svg`, **cualquier ruta devuelva internamente `/index.html`** con estado `200`. Así arranca React, `BrowserRouter` lee `/catalogo` de la URL y muestra `PaginaCatalogo`.

### ¿Tiene rutas protegidas?
**No hay rutas protegidas mediante componentes *guard* (tipo `<ProtectedRoute>`) en `src/App.jsx:49-63`.** Todas las rutas son accesibles en el enrutador, y cada página privada decide qué mostrar según el estado `usuario` de `useAutenticacion()`:
- `PaginaCuenta` (`src/vista/paginas/CuentaPage.jsx:125-143`) y `PaginaSeguimiento` (`src/vista/paginas/SeguimientoPage.jsx:126-148`) devuelven una pantalla alternativa invitando a iniciar sesión cuando `!usuario?.autenticado`.
- `PaginaCheckout` (`src/vista/paginas/CheckoutPage.jsx:339-343`) ejecuta `navigate('/login?redirect=/checkout', { replace: true })` dentro de un `useEffect`.
- La seguridad real de los datos no depende del frontend, sino de las políticas **RLS** en Supabase y la verificación de **JWT** en las Edge Functions.

---

## 8. Datos y backend (Supabase)

La aplicación separa sus datos en **dos proyectos Supabase independientes** configurados en `src/config/supabaseClient.js:11-34`:

1. **`supabaseCore` (`ecommerce-core`)**:
   - **Qué guarda**: catálogo (`productos`, `categorias`, `marcas`, `especificaciones_producto`, `terminos_busqueda`), configuración del negocio (`configuracion_tienda`), contenido de soporte (`preguntas_frecuentes`, `mensajes_contacto`), autenticación y cuentas (`auth.users`, `perfiles`, `direcciones_guardadas`, `datos_fiscales_guardados`), carrito persistido (`items_carrito`) y reseñas (`resenas` y vista `vista_resenas_agregados`).
   - **Autenticación**: `AuthContext.jsx` usa `supabaseCore.auth` (`getSession`, `onAuthStateChange`, `signInWithPassword`, `signUp`, `resetPasswordForEmail`, `signOut`, `updateUser`).
   - **RPCs (funciones SQL en Core)** encontradas en migraciones y llamadas desde el modelo:
     - `fusionar_carrito(items)` (`20261112000004...sql:9-38`): combina el carrito local de invitado con `items_carrito` usando `on conflict` y máximo 99 unidades, solo para productos activos.
     - `guardar_direccion(...)` y `establecer_direccion_predeterminada(...)` (`20261120000007...sql:11-80,146-183`): insertan y alternan dirección predeterminada en una sola transacción SQL con `SECURITY INVOKER`.
     - `guardar_dato_fiscal(...)` y `establecer_dato_fiscal_predeterminado(...)` (`20261120000007...sql:83-143,186-223`): aseguran atomicidad y validan pertenencia al usuario.
     - `es_identificacion_valida(p)` (`20261112000005...sql:18-75`): valida Cédula, RUC y `9999999999999` (Consumidor Final) en Postgres.
     - `guardar_resena(...)` y `obtener_estadisticas_resenas(...)` (`20261112000002...sql:16-154`): guardan reseñas (solo ejecutables por `service_role`) y devuelven estadísticas.

2. **`supabaseTx` (`ecommerce-tx`)**:
   - **Qué guarda**: inventario en tiempo real (`inventario`), pedidos y estados (`pedidos`, `detalles_pedido`, `estados_pedido`, `historial_estados_pedido`, `pagos`).
   - **Seguridad y automatización (`20261112000001_tx_seguridad_pedidos_estados_cron.sql`)**:
     - Permite lectura pública (`SELECT`) únicamente sobre `inventario` y `estados_pedido` (líneas 17-18).
     - Restringe `pedidos`, `detalles_pedido`, `historial_estados_pedido`, `pagos` y la RPC `registrar_pedido` exclusivamente a `service_role` (líneas 13-30), impidiendo que el navegador lea o altere pedidos ajenos por PostgREST directo.
     - Configura la extensión `pg_cron` (líneas 5, 33-101) ejecutando `avanzar_estados_pedidos(2)` cada minuto (`* * * * *`) para avanzar los pedidos de `2` (*En preparación*) → `3` (*En camino (Quito)*) → `4` (*Entregado*) cada 2 minutos automáticamente.

### Las 5 Edge Functions (`supabase/functions/`)

Son funciones serverless escritas en TypeScript para el runtime Deno de Supabase, desplegadas junto a la base de datos:

| Función | Proyecto | Qué hace exactamente | Archivo |
| :--- | :--- | :--- | :--- |
| `registrar-pedido` | TX | Valida JWT en Core, consulta precios reales y configuración en Core, invoca RPC `registrar_pedido` en TX con `service_role` y devuelve el pedido creado (`409` si no hay stock). | `supabase/functions/registrar-pedido/index.ts:29-289` |
| `mis-pedidos` | TX | Valida JWT en Core y devuelve todos los pedidos de `user.id` en TX ordenados del más reciente al más antiguo. | `supabase/functions/mis-pedidos/index.ts:29-118` |
| `consultar-pedido` | TX | Valida JWT en Core y consulta un pedido específico filtrando simultáneamente por `numero_pedido` y `usuario_id = user.id` (`404` si no pertenece). | `supabase/functions/consultar-pedido/index.ts:29-137` |
| `verificar-compra` | TX | Valida JWT en Core y verifica en `pedidos` + `detalles_pedido` si el usuario compró un `producto_id` (`{ compro: boolean }`). | `supabase/functions/verificar-compra/index.ts:29-123` |
| `publicar-resena` | Core | Valida JWT en Core, llama por HTTP a `verificar-compra` en TX (`403` si no compró) y ejecuta `guardar_resena` en Core con `service_role` marcando `compra_verificada = true`. | `supabase/functions/publicar-resena/index.ts:28-169` |

### `localStorage` y manejo de `.env`
- **Carrito de invitados**: `src/modelo/carritoModelo.js:15-72` guarda únicamente `[{ producto_id, cantidad, seleccionado }]` bajo la clave `tienda_perifericos_carrito_v2`, nunca precios ni stock inventados.
- **Resumen de sesión**: `src/controlador/AuthContext.jsx:21,88` guarda `{ id, email, nombre, autenticado }` bajo `tienda_perifericos_sesion_activa_v1` (nunca contraseñas), y limpia claves antiguas al arrancar y al cerrar sesión (`AuthContext.jsx:25,303-306`).
- **Variables de entorno**: `.env.example:1-9` sirve como plantilla sin secretos para copiarla a `.env.local`. El archivo `.gitignore:13` ignora `*.local`, protegiendo `.env.local` de subirse al repositorio Git (aunque `.env` sin `.local` no figura en `.gitignore`).

---

## 9. Estilos, accesibilidad y despliegue

### CSS plano (sin librería de componentes UI)
- `package.json:12-28` confirma que **no** existe Tailwind CSS, Bootstrap, Material UI ni ninguna librería externa de componentes visuales.
- Toda la apariencia se construye con CSS plano en dos archivos importados en `src/App.jsx:26-27` (e `index.css` también en `src/main.jsx:7`):
  - `src/index.css` (287 líneas): define variables CSS globales en `:root` (paleta morada `#481b7e`, colores semánticos, área táctil mínima `--touch-target-min: 44px`, tipografía de sistema), `:focus-visible`, `.sr-only`, `.skip-link`, `.btn-primary`, `.btn-secondary`, `.toast-notificacion` y `.spinner`.
  - `src/App.css` (5,534 líneas): define `.app-shell`, cabecera estilo tienda, tarjetas, grilla del catálogo, detalle en 3 columnas, checkout, comprobante, cuenta, seguimiento y reglas `@media` responsivas (`1024px`, `960px`, `900px`, `768px`, `640px`), `@media (prefers-reduced-motion: reduce)` (`src/App.css:2475`) y `@media print` (`src/App.css:3432`) para imprimir el comprobante ocultando navegación y botones.

### Calidad de código con ESLint
- `eslint.config.js:11-25` usa el formato *Flat Config* de ESLint, ignora `dist/`, aplica a `**/*.{js,jsx}` las reglas recomendadas de JavaScript (`@eslint/js`), `eslint-plugin-react-hooks` y `eslint-plugin-react-refresh` (que advierte si un archivo `.jsx` exporta cosas que impidan el Fast Refresh).

### Despliegue en Vercel (`vercel.json:1-29`)
1. **`rewrites` (`vercel.json:3-8`)**: redirige cualquier ruta de navegación que no sea un archivo con extensión ni pertenezca a `/assets/` o `/img/` hacia `/index.html`, evitando el error 404 al recargar rutas de React Router.
2. **`headers` (`vercel.json:9-28`)**:
   - Para `/assets/(.*)`: `Cache-Control: public, max-age=31536000, immutable` (1 año). Es seguro cachearlo para siempre porque Vite agrega un **hash único del contenido** al nombre de cada archivo (ej. `vendor-8AhHaq_r.js`); si el código cambia, cambia el nombre del archivo.
   - Para `/index.html`: `Cache-Control: no-cache, no-store, must-revalidate`. El navegador debe pedir siempre el `index.html` actualizado para enterarse de los nuevos nombres con hash en `/assets/` tras cada nuevo despliegue.

---

## 10. CÓMO COMPROBARLO EN EL NAVEGADOR (guion de demostración)

Guía práctica paso a paso para ejecutar durante la defensa académica. *(Nota: los pasos interactivos en navegador y la ejecución de `npm` quedan marcados como **pendientes de verificar en vivo**, ya que este documento se redactó sin servidor navegador abierto ni binario `node`/`npm` accesible dentro del entorno aislado).*

### Prueba 1: Demostrar que es una SPA con React (`view-source`) — *pendiente de verificar en vivo*
- **Qué abrir**: el sitio en `http://localhost:5173` (con `npm run dev`) o en la URL de Vercel.
- **Qué hacer**: clic derecho → *Ver código fuente de la página* (`Ctrl + U`).
- **Qué se debe ver**: exactamente el contenido de `index.html` (o `dist/index.html` en producción): un `<div id="root"></div>` completamente vacío y `<script type="module" ...>`.
- **Qué demuestra**: el servidor no envía el HTML del catálogo ni los productos; React construye toda la página en el navegador.

### Prueba 2: Inspeccionar el DOM vivo y la accesibilidad (`DevTools → Elements`) — *pendiente de verificar en vivo*
- **Qué abrir**: *DevTools (`F12`) → Elements*.
- **Qué hacer**: expandir `<div id="root">`, presionar `Tab` una vez en la página y observar el primer enlace; luego abrir el menú de usuario y agregar un producto al carrito.
- **Qué se debe ver**: dentro de `#root` aparecen `<a href="#main-content" class="skip-link">`, `<div role="status" aria-live="polite" class="sr-only">`, `<header>`, `<main id="main-content">` y `<footer>`. Al abrir el menú de usuario cambia `aria-expanded="false"` a `"true"`.
- **Qué demuestra**: React DOM inyectó la interfaz en `#root` con atributos ARIA reales.

### Prueba 3: Inspeccionar árbol de componentes y re-renderizados (`React Developer Tools`) — *pendiente de verificar en vivo*
- **Qué abrir**: extensión **React Developer Tools** (en modo desarrollo con `npm run dev`) → pestañas *Components* y *Profiler*.
- **Qué hacer**:
  1. En *Components*, mirar la jerarquía superior (`BrowserRouter` → `ProveedorAutenticacion` → `ProveedorCarrito` → `Encabezado`...). Seleccionar `Encabezado` y escribir en el buscador para ver cambiar su estado `terminoBusqueda` en vivo.
  2. En *Profiler*, pulsar *Record*, hacer clic en *"Agregar al carrito"* en una `TarjetaProducto` y detener la grabación.
- **Qué se debe ver**: el árbol de proveedores de Context API y un re-render focalizado en la tarjeta, `ProveedorCarrito`, `NotificacionCarrito`, `AnunciadorAccesible` y `Encabezado` (badge del carrito), sin recargar el resto de la página.
- **Qué demuestra**: uso real de Context API, `useState` y actualización eficiente del DOM virtual.

### Prueba 4: Módulos de Vite en desarrollo vs. chunks en producción (`DevTools → Network`) — *pendiente de verificar en vivo*
- **Qué abrir**: *DevTools → Network* (marcar *Disable cache* y filtrar por *JS* / *Fetch-XHR*).
- **Qué hacer**:
  1. Con `npm run dev`: recargar la página.
  2. Con `npm run preview` (o Vercel): recargar la página y luego hacer clic en una categoría o agregar al carrito.
- **Qué se debe ver**:
  - En **dev**: peticiones a `/@vite/client`, `/@react-refresh` y `/src/main.jsx` (módulos ES sin empaquetar).
  - En **producción**: archivos con hash en `/assets/` (`vendor-*.js`, `supabase-*.js`, `index-*.js`, `rolldown-runtime-*.js`, `index-*.css`), reflejo directo de `manualChunks` en `vite.config.js:13-18`.
  - En **Fetch/XHR**: peticiones hacia ambos dominios Supabase (`rest/v1/productos`, `rest/v1/inventario`, `rest/v1/vista_resenas_agregados`, etc.).
- **Qué demuestra**: diferencia entre el servidor dev de Vite y el bundle optimizado de producción, y la separación entre Supabase Core y TX.

### Prueba 5: Navegación SPA, ruta dinámica, 404 y recarga (`React Router` + `vercel.json`) — *pendiente de verificar en vivo*
- **Qué abrir**: barra de direcciones y *Network* (filtro *Doc*).
- **Qué hacer**:
  1. Navegar desde `/` → `/catalogo` → clic en **"Ver detalles"** de un producto (`/producto/1`) → escribir una ruta falsa como `/no-existe`.
  2. En Vercel (o `npm run preview`), estando en `/catalogo`, presionar `F5` para recargar.
- **Qué se debe ver**: al navegar por clics no aparece ninguna nueva petición tipo *Doc* (`index.html`), solo peticiones de datos a Supabase; `/producto/<id>` muestra ese producto específico; `/no-existe` muestra la página Error 404 de `NoEncontradaPage.jsx`; al recargar `/catalogo` en Vercel responde `200 OK` devolviendo `index.html` gracias a `vercel.json:3-8`.
- **Qué demuestra**: enrutamiento en cliente con React Router y funcionamiento del *rewrite* en Vercel.

### Prueba 6: Carrito de invitado y fusión al iniciar sesión (`Application → Local Storage`) — *pendiente de verificar en vivo*
- **Qué abrir**: *DevTools → Application → Storage → Local Storage*.
- **Qué hacer**: sin iniciar sesión, agregar un producto al carrito y revisar las claves guardadas; luego iniciar sesión con una cuenta válida.
- **Qué se debe ver**: como invitado aparece `tienda_perifericos_carrito_v2` con `[{"producto_id":...,"cantidad":1,"seleccionado":true}]` (y la petición en *Network* a `inventario` en TX). Al iniciar sesión, *Network* muestra la llamada a `rpc/fusionar_carrito`, `tienda_perifericos_carrito_v2` desaparece de `localStorage` y aparece `tienda_perifericos_sesion_activa_v1` con `{ id, email, nombre, autenticado: true }`.
- **Qué demuestra**: persistencia híbrida y fusión atómica en servidor.

### Prueba 7: Efecto de `StrictMode` y HMR / Fast Refresh — *pendiente de verificar en vivo*
- **Qué abrir**: *DevTools → Console* y el editor de código junto al navegador con `npm run dev` corriendo.
- **Qué hacer**: observar mensajes en consola al cargar y luego editar un texto visible en `HeroBanner.jsx` (sin guardar cambios permanentes en el repo durante la demo o revirtiéndolo luego) mientras hay texto escrito en el buscador del `Encabezado`.
- **Qué se debe ver**: el cambio de texto aparece instantáneamente en el navegador sin borrar lo escrito en el buscador (Fast Refresh/HMR). Si se pone un `console.log` temporal en un `useEffect`, en modo dev se imprime dos veces por `<StrictMode>`.
- **Qué demuestra**: ciclo de desarrollo rápido con `@vitejs/plugin-react` y detección temprana de efectos con `StrictMode`.

### Prueba 8: Comprobaciones en terminal (`npm run lint` y `npm run build`) — *pendiente de verificar en vivo*
- **Qué abrir**: terminal en la raíz del proyecto.
- **Qué hacer**: ejecutar `npm run lint` y luego `npm run build`.
- **Qué se debe ver**:
  - `npm run lint`: finaliza con código de salida `0` y sin errores (si existieran errores de sintaxis, variables sin usar o violación de reglas de hooks, los listaría por archivo y línea).
  - `npm run build`: muestra el resumen de archivos generados en `dist/assets/` (CSS y JS con sus hashes y pesos, incluyendo `vendor`, `supabase`, `index` y `rolldown-runtime`).

---

## 11. Preguntas probables del jurado

1. **¿Por qué usaron React y no solo HTML, CSS y JavaScript puro?**
   Porque una tienda con catálogo filtrable en vivo, carrito compartido entre cabecera/tarjetas/página, checkout multipaso y seguimiento en tiempo real requiere sincronizar muchos datos en pantalla. React divide la vista en componentes reutilizables (`ProductCard.jsx:17`) y actualiza automáticamente la interfaz cuando cambia el estado (`useState`, Context API), evitando manipular el DOM a mano con riesgo de desincronización.

2. **¿Qué es el DOM virtual y qué ventaja aporta aquí?**
   Es una copia ligera en memoria de la estructura HTML. Cuando cambia la cantidad del carrito en `CarritoContext.jsx:237-278`, React compara el DOM virtual nuevo con el anterior y solo actualiza el número en el badge del `Header.jsx:225-227` y la fila afectada, sin destruir ni repintar toda la página.

3. **¿Por qué usaron Context API en vez de pasar `props` a todas las páginas?**
   Para evitar *prop drilling*. Tanto `Encabezado`, `TarjetaProducto`, `NotificacionCarrito`, `AnunciadorAccesible` como `CarritoPage` y `CheckoutPage` necesitan leer o modificar la sesión y el carrito. Con `ProveedorAutenticacion` y `ProveedorCarrito` en `src/App.jsx:36-37`, cualquier componente accede directo con `useAutenticacion()` o `useCarrito()`.

4. **¿Por qué la bandera `let activo = true` dentro de tantos `useEffect`?**
   Para evitar condiciones de carrera (*race conditions*) y actualizaciones sobre componentes desmontados. Por ejemplo, en `src/controlador/useCatalogo.js:46-84`, si el usuario cambia rápido de categoría, el `cleanup` marca `activo = false` en la petición anterior para descartar su respuesta si llega tarde.

5. **¿Para qué sirven `useCallback` y `useMemo` en este código?**
   `useCallback` estabiliza referencias de funciones que son dependencias de `useEffect` (como `sincronizarCarrito` en `CarritoContext.jsx:46-107` o `resetearFiltros` en `useCatalogo.js:109-118`) para evitar bucles infinitos. `useMemo` evita recalcular los totales del carrito (`CarritoContext.jsx:390-392`) si cambia otro estado no relacionado.

6. **¿Por qué usar Vite en lugar de herramientas más antiguas como Webpack o Create React App?**
   Vite arranca casi al instante en desarrollo usando módulos ES nativos del navegador (`index.html:15`), ofrece Fast Refresh con `@vitejs/plugin-react` (`vite.config.js:9`) y genera un build de producción compacto con división de código (`manualChunks` en `vite.config.js:13-18`). Además, Create React App está obsoleto y no soporta de forma nativa el ecosistema moderno de React 19.

7. **¿Por qué las claves de Supabase (`VITE_*`) están en el código del navegador? ¿No es un riesgo de seguridad?**
   En Vite, toda variable `VITE_*` se incrusta en el JS del cliente (`src/config/supabaseClient.js:9-15`), por lo que es visible en el navegador. Solo se exponen URLs y claves `anon` (públicas por diseño). Las tablas sensibles (`pedidos`, `pagos`) bloquean el acceso público con RLS (`supabase/migrations/20261112000001...sql:21-29`), y las claves administrativas `service_role` nunca salen de las Edge Functions en el servidor (`supabase/functions/registrar-pedido/index.ts:173`).

8. **¿Qué pasa si falta una variable de entorno `VITE_CORE_*` o `VITE_TX_*` al arrancar?**
   `src/config/supabaseClient.js:17-27` valida al inicio que existan las variables de Core y TX y lanza un `Error` explícito deteniendo la inicialización antes de intentar conectar a un proyecto incorrecto.

9. **¿Por qué existen dos clientes (`supabaseCore` y `supabaseTx`)?**
   Separa el dominio de catálogo, cuentas, direcciones y reseñas (`Core`) del dominio transaccional de inventario y pedidos (`TX`), definido en `src/config/supabaseClient.js:29-30`. Cuando una operación de `TX` requiere autenticar al usuario (como `registrar-pedido`), la Edge Function recibe el JWT emitido por `Core` y lo verifica contra `Core` antes de escribir en `TX`.

10. **¿Por qué `vercel.json` tiene un `rewrite` hacia `/index.html`?**
    Porque en una SPA las rutas como `/catalogo` o `/producto/5` solo existen en JavaScript (React Router), no como archivos físicos en `dist/`. Sin el `rewrite` (`vercel.json:3-8`), recargar la página o abrir un enlace compartido daría un 404 en Vercel.

11. **¿Por qué `Registro` y `Login` usan el mismo componente `PaginaLogin`?**
    Porque comparten campos, validaciones y alertas de autenticación. `src/App.jsx:55-56` monta `PaginaLogin` en `/login` y `<PaginaLogin modoInicial="registro" />` en `/registro`, evitando duplicar código (`src/vista/paginas/LoginPage.jsx:18,26-41`).

12. **¿Cómo garantizan que un cliente no falsifique el precio, el stock o una reseña verificada desde el navegador?**
    El navegador nunca decide el precio ni escribe pedidos o reseñas verificadas directamente en las tablas:
    - `registrar-pedido/index.ts:98-170` vuelve a consultar los precios reales en Core y descuenta inventario atómicamente en TX.
    - `publicar-resena/index.ts:96-144` consulta `verificar-compra` en TX antes de llamar con `service_role` a `guardar_resena`, y la política RLS `resenas_insertar_propia` (`20261112000002...sql:104-105`) prohíbe que un cliente inserte `compra_verificada = true` por su cuenta.

---

## 12. Glosario

- **SPA (*Single Page Application*)**: aplicación web que carga un solo HTML inicial y cambia de pantalla dinámicamente con JavaScript sin recargar la página completa.
- **JSX**: extensión de sintaxis de JavaScript que permite escribir etiquetas similares a HTML dentro de componentes React (`src/App.jsx:43`).
- **Componente**: función reutilizable que recibe datos (`props`) y devuelve la interfaz (JSX) de una parte de la pantalla.
- **Prop (*Property*)**: dato de solo lectura que un componente padre pasa a un componente hijo.
- **Estado (*State*)**: memoria interna de un componente (`useState`) cuyo cambio provoca que React vuelva a dibujar la interfaz.
- **Hook**: función especial de React cuyo nombre inicia con `use` (`useState`, `useEffect`, `useCarrito`) para dotar de estado, ciclo de vida o contexto a componentes funcionales.
- **Renderizado / Re-renderizado**: proceso por el cual React ejecuta un componente para calcular qué debe mostrarse en el DOM virtual y actualizar lo que cambió.
- **DOM Virtual**: representación en memoria del árbol HTML que React usa para comparar cambios antes de modificar el navegador real.
- **Context API**: mecanismo de React para compartir datos globales (como sesión o carrito) sin pasar `props` por cada nivel intermedio.
- **HMR (*Hot Module Replacement*) / Fast Refresh**: tecnología de Vite que actualiza un archivo editado en el navegador al instante sin recargar la página ni perder el estado.
- **Bundle / Chunk**: archivo JavaScript empaquetado para producción; dividirlo en *chunks* (`vendor`, `supabase`, `index`) permite cachear librerías por separado.
- **Rewrite**: regla del servidor (`vercel.json`) que entrega `index.html` internamente ante rutas virtuales de React Router sin cambiar la URL del usuario.
- **PostgREST**: capa automática de Supabase que expone tablas y vistas de PostgreSQL como una API REST consultable con `.from().select()`.
- **RPC (*Remote Procedure Call*)**: llamada directa desde JavaScript (`supabase.rpc(...)`) a una función SQL almacenada en PostgreSQL.
- **Edge Function**: función de servidor (TypeScript/Deno) ejecutada en la infraestructura de Supabase para lógica sensible o coordinación entre proyectos (`Core` y `TX`).
- **RLS (*Row Level Security*)**: seguridad a nivel de fila en PostgreSQL que controla qué registros puede ver o modificar cada usuario.
- **JWT (*JSON Web Token*)**: credencial firmada que Supabase Auth entrega al iniciar sesión para identificar al usuario en peticiones posteriores.

---

## 13. Observaciones y límites

A continuación se listan detalles técnicos, inconsistencias menores y límites encontrados al auditar el código real (sin modificar nada):

1. **Archivo `/favicon.svg` faltante**: `index.html:7` enlaza `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` y `vercel.json:5` lo excluye del *rewrite*, pero `public/favicon.svg` no existe en el repositorio (verificado en disco: solo existe `public/img/productos/`).
2. **Recursos de plantilla sin uso en `src/assets/`**: existen `src/assets/hero.png`, `src/assets/react.svg` y `src/assets/vite.svg`, pero ningún archivo de `src/` los importa.
3. **URLs y clave `anon` de respaldo escritas en código**: aunque `src/config/supabaseClient.js:17-27` exige las variables `VITE_*` y lanza error si faltan, `src/modelo/checkoutModelo.js:44-45` y `src/modelo/catalogoModelo.js:439,485` conservan URLs de respaldo hardcoded (y `checkoutModelo.js:45` incluye una `anon` key de respaldo). Lo mismo ocurre en las Edge Functions (`consultar-pedido/index.ts:26-27`, `mis-pedidos/index.ts:26-27`, `registrar-pedido/index.ts:26-27`, `verificar-compra/index.ts:26-27`, `publicar-resena/index.ts:26`).
4. **Excepciones a la capa Modelo en dos vistas**:
   - `src/vista/paginas/ContactoPage.jsx:9,71-73` importa `supabaseCore` directamente y hace `.from('mensajes_contacto').insert(payload)` dentro de la vista, en vez de delegarlo a un modelo.
   - `src/vista/paginas/RestablecerContrasenaPage.jsx:9,51,61,112` importa `supabaseCore` directamente para verificar la sesión de recuperación y llamar a `updateUser`.
5. **Checkbox `"Mantener mi sesión iniciada"` sin efecto funcional**: `src/vista/paginas/LoginPage.jsx:53,270-275` mantiene el estado controlado `recordarSesion`, pero `manejarInicioSesion` (`LoginPage.jsx:79`) llama a `iniciarSesion(correo, contrasena)` sin usar ese booleano; Supabase Auth persiste la sesión por defecto en el navegador independientemente de esa casilla.
6. **Actualización de estado durante el render en `LoginPage.jsx`**: `src/vista/paginas/LoginPage.jsx:35-39` ejecuta `setClavePrevia` y `setModoManual(null)` condicionalmente en el cuerpo del renderizado (patrón válido en React para derivar estado al cambiar props/URL, pero poco habitual y propenso a preguntas del jurado).
7. **Uso de `eslint-disable-next-line` y `queueMicrotask`**:
   - `src/controlador/useCatalogo.js:26` deshabilita `react-hooks/exhaustive-deps` en `useMemo` para ignorar cambios de identidad de `filtrosIniciales`.
   - `src/controlador/CarritoContext.jsx:99` y `src/vista/paginas/ProductoDetallePage.jsx:60,75` envuelven llamadas iniciales de `setState` dentro de `queueMicrotask` en `useEffect` para cumplir la regla de React Hooks v7.
8. **Errores silenciados con `.catch(() => {})`**: presentes en `CarritoContext.jsx:33` (carga de configuración), `AmazonFeatureCards.jsx:28` (categorías destacadas), `LandingPage.jsx:36` (FAQ en inicio) y `SeguimientoPage.jsx:66-68` (carga inicial de historial). Si Supabase falla en esas consultas, no se muestra aviso al usuario (en `CarritoContext` quedan valores por defecto de `calcularTotales` en `carritoModelo.js:441-443`). En `catalogoModelo.js:501` y `checkoutModelo.js:73`, `.catch(() => ({}))` sobre `resp.json()` es intencional para manejar respuestas no-JSON antes de revisar `resp.ok`.
9. **Posible carrera al recargar `/checkout` o `/seguimiento` autenticado**:
   - `AuthContext.jsx:32-33` inicia con `usuario = USUARIO_INVITADO` (`autenticado: false`) y `cargandoSesion = true` mientras `getSession()` responde.
   - `CheckoutPage.jsx:340` verifica `!usuario?.autenticado && !ordenConfirmada && !cargandoInicial`, pero **no** consulta `cargandoSesion` de `useAutenticacion()`. Si el usuario recarga `/checkout` estando logueado y `useCheckout` termina antes que `getSession()`, podría redirigir momentáneamente a `/login`.
   - `SeguimientoPage.jsx:24` inicializa `cargando` con `Boolean(usuario?.autenticado && usuario?.id)` y luego `useEffect([codigoUrl, usuario])` (`SeguimientoPage.jsx:28-75`) no vuelve a poner `setCargando(true)` al resolverse `usuario`, por lo que al recargar `/seguimiento` puede verse brevemente la pantalla de invitado antes de cargar el pedido.
10. **Posible doble petición en `/catalogo?q=...` y parámetro extra en seguimiento**:
    - En `CatalogoPage.jsx:45-70`, al entrar con `?q=...`, `useCatalogo` dispara `obtenerProductos()` al montar, el primer `useEffect` dispara `buscar(terminoBusqueda)` y el tercer `useEffect` dispara `actualizarFiltros({ categoria_id: null })` al no haber `?cat=`, generando consultas superpuestas.
    - `SeguimientoPage.jsx:36,86,110` llama `CheckoutModelo.consultarPedidoPorCodigo(codigo, usuario.id)`, pero `checkoutModelo.js:546` solo recibe `(codigo)` (el segundo argumento se ignora porque la Edge Function identifica al usuario mediante el token JWT).
11. **Campos cargados que no se muestran en tarjeta o discrepancias menores**:
    - `catalogoModelo.js:105-106` calcula `calificacion` y `num_resenas` para cada producto en el catálogo, pero `ProductCard.jsx` no los renderiza.
    - `App.jsx:26` vuelve a importar `./index.css` aunque ya fue importado en `src/main.jsx:7`.
    - `App.jsx:3` y `LandingPage.jsx:4` hablan de arquitectura `MVS`, mientras `catalogoModelo.js:4` habla de `MVC`.
    - `LandingPage.jsx:172` repite el número `6` en el comentario `{/* 6. Preguntas Frecuentes */}` justo después de `{/* 6. Franja de Garantías y Cobertura */}`.
    - `CLAVE_SESION_LOCAL` (`AuthContext.jsx:21`) se escribe en `localStorage`, pero nunca se lee al iniciar la app (la sesión se obtiene siempre de `supabaseCore.auth.getSession()`).
    - `.gitignore:13` ignora `*.local` (protege `.env.local`), pero no incluye `.env` sin sufijo.
12. **Límites de verificación en este entorno**:
    - No se ejecutaron en vivo `npm run lint`, `npm run build` ni `npm run dev` porque `node` y `npm` no estaban disponibles dentro del entorno de terminal aislado; sin embargo, la carpeta `dist/` ya generada sí fue inspeccionada directamente en disco.
    - Todas las comprobaciones en navegador de la **Sección 10** (DevTools, React Developer Tools, Network en vivo, Local Storage y comportamiento con credenciales reales de Supabase) quedan pendientes de verificación en vivo por el equipo.
    - El contenido completo de `.env.local` no se leyó para preservar la confidencialidad de las variables locales de entorno, y los esquemas SQL iniciales previos a la carpeta `supabase/migrations/` (es decir, la definición base de tablas anteriores a las 8 migraciones incrementales) no están presentes en el repositorio como un archivo `schema.sql` inicial.
