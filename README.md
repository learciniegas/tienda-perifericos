# Tienda de periféricos

Aplicación de comercio electrónico creada con React y Vite. Permite explorar un catálogo de periféricos, filtrar productos, administrar un carrito y consultar el seguimiento de pedidos.

## Requisitos

- Node.js y npm.

## Iniciar el proyecto

Instala las dependencias y ejecuta el servidor de desarrollo:

```bash
npm install
npm run dev
```

Vite mostrará la dirección local en la que se puede abrir la aplicación.

## Comprobaciones

```bash
npm run lint
npm run build
```

`lint` revisa el código con ESLint y `build` genera la versión de producción en `dist/`.

## Organización del código

- `src/modelo/`: datos de respaldo y lógica de acceso al catálogo y al carrito.
- `src/controlador/`: contextos y hooks que coordinan el estado de la aplicación.
- `src/vista/componentes/`: componentes reutilizables de la interfaz.
- `src/vista/paginas/`: páginas asociadas a las rutas de la tienda.
- `src/config/`: configuración de los clientes de Supabase.

Los nombres internos de componentes y de lógica, así como los comentarios explicativos, están en español. Se conservan los términos que forman parte de las API de React y Supabase, los atributos HTML/ARIA, los nombres de tablas y campos externos, y las clases CSS compartidas con las hojas de estilo.

## Reglas de desarrollo e integración con Supabase

- **Manejo de consultas PostgREST (`supabase-js`)**: Los query builders de Supabase (`.from().select()`, `.insert()`, `.update()`, `.delete()`, `.rpc()`) son thenables pero **no son promesas nativas completas y no exponen el método `.catch()`**. Encadenar `.catch()` a un builder lanza un `TypeError: ... .catch is not a function` antes de que se envíe la solicitud HTTP. La convención obligatoria del proyecto es usar siempre sintaxis `async/await` estructurada:
  ```javascript
  const { data, error } = await supabaseCore.from('tabla').select('*')
  if (error) {
    // Manejar error explícitamente o mapear códigos conocidos (23505, 23514)
  }
  ```
- **Transacciones y atomicidad**: Toda operación que requiera mantener consistencia de registros (como guardar una dirección o dato fiscal predeterminado) se realiza a través de funciones SQL atómicas (`guardar_direccion`, `guardar_dato_fiscal`, `establecer_*_predeterminada`) con `SECURITY INVOKER` y `set search_path = ''`.

## Modo pruebas de usabilidad (Auth sin verificación de correo)

El plan gratuito de Supabase impone un límite estricto de **2 correos por hora** a través del servidor SMTP predeterminado. Para sesiones de pruebas de usabilidad con múltiples usuarios registrándose en simultáneo, se desactiva la confirmación obligatoria por correo en el proyecto `ecommerce-core`:

### Desactivar confirmación de correo para pruebas:
1. Ingresa a la consola de Supabase de **ecommerce-core** (`gkzkllnyveybjulyouiw`).
2. Ve a **Authentication** en la barra lateral izquierda → **Sign In / Providers**.
3. Haz clic en el proveedor **Email**.
4. Desactiva la casilla **Confirm email**.
5. Guarda los cambios (**Save**).
6. A partir de ese momento, `supabase.auth.signUp()` devolverá inmediatamente una sesión activa (`data.session`), permitiendo a los evaluadores ingresar directamente al catálogo o al checkout, fusionando su carrito sin esperar un correo de verificación.

> [!WARNING]
> Las funciones de **recuperar contraseña** y **cambio de correo electrónico** en la pestaña de perfil seguirán enviando correos reales y continuarán contando contra la cuota horaria de Supabase Auth. Para pruebas masivas de restablecimiento se recomienda coordinar espaciamientos o configurar un proveedor SMTP personalizado (SendGrid, Resend, etc.).

### Reactivación antes de producción:
Antes de publicar o promover la aplicación a producción pública:
1. Vuelve a **Authentication** → **Sign In / Providers** → **Email** en `ecommerce-core`.
2. Vuelve a activar la casilla **Confirm email**.
3. Guarda los cambios (**Save**).
4. La aplicación volverá automáticamente al flujo de verificación por correo mediante la rama `requiereConfirmacion` que se mantiene activa en el código.
