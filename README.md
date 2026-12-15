# Sonido Vivo – Frontend (React + TypeScript)

Tienda online de instrumentos musicales **Sonido Vivo**. Es una aplicación React (SPA) que consume los microservicios Spring Boot a través de un API Gateway: catálogo con filtros, carrito, registro e inicio de sesión con JWT, perfil y panel de administración.

- Backend (microservicios): https://github.com/SolntHR/MS-FullStack2
- Asignatura: DSY1104 Desarrollo Fullstack II – Duoc UC
- Equipo: Solange Hernández y Matías Mazzo

## Tecnologías

- React 19 + TypeScript + Vite
- React Router (rutas públicas, privadas y por rol)
- Bootstrap 5.3 (diseño responsivo)
- Leaflet / React Leaflet (mapa de la tienda)
- Vitest + React Testing Library + jsdom (pruebas unitarias) y coverage v8 (cobertura)

## Requisitos

- Node.js 20 o superior y npm
- Backend en ejecución (Eureka, microservicios y API Gateway en el puerto 8090). Ver el README de [MS-FullStack2](https://github.com/SolntHR/MS-FullStack2)

## Instalación y ejecución

```
npm install        # solo la primera vez
npm run dev        # abre http://localhost:5173
```

El archivo `.env` indica la dirección del API Gateway:

```
VITE_API_URL=http://localhost:8090
```

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila TypeScript y genera la versión de producción en `dist/` |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm run coverage` | Pruebas + informe de cobertura (consola y `coverage/index.html`) |

## Cuentas de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@sonidovivo.cl | Admin1234 |
| Cliente | cliente@sonidovivo.cl | Cliente1234 |

## Funcionalidades

**Públicas:** inicio con carrusel y productos destacados, catálogo con búsqueda y filtros por categoría, detalle de producto, noticias, quiénes somos (con video embebido), contacto con mapa y formulario, registro e inicio de sesión. El enlace de la página actual se destaca en la barra de navegación.

**Cliente (con sesión):** perfil editable, cambio de contraseña, foto de perfil, "Mis mensajes" con las respuestas de la tienda y carrito guardado en el backend. El carrito del visitante se traspasa al iniciar sesión.

**Administrador:** panel de control, mantenedor de productos (CRUD), mantenedor de usuarios, noticias y respuesta a mensajes de contacto.

## Integración con el backend

Todas las peticiones pasan por `src/api/cliente.ts`:

- Arma la URL con `VITE_API_URL` y envía `Authorization: Bearer <token>` cuando hay sesión.
- Convierte los errores del backend en `ErrorApi` (status, mensaje y errores por campo) para mostrarlos bajo cada campo del formulario.
- Ante un **401** con token, borra la sesión y emite el evento `sesion-expirada`.

Cada recurso tiene su módulo en `src/api` (`auth`, `usuarios`, `productos`, `categorias`, `carrito`, `contactos`, `noticias`) con las operaciones GET, POST, PATCH y DELETE que usa cada vista.

## Autenticación y sesión

- `AuthContext` guarda el token, su fecha de expiración y los datos públicos del usuario en `localStorage` (nunca la contraseña).
- Al recargar la página, la sesión se restaura solo si el token no ha vencido y se confirma con `GET /usuarios/perfil`.
- La sesión se cierra automáticamente al vencer el token (2 horas) o al recibir un 401.
- `RutaProtegida` restringe las rutas: sin sesión redirige a `/login`; `/admin/*` exige el rol Administrador.

## Validación de formularios

- Validaciones en `src/data/validaciones.ts`: RUN chileno (módulo 11), correo, contraseña (mínimo 8 caracteres con mayúscula, minúscula y número) y datos del producto.
- `CampoFormulario` asocia cada etiqueta a su campo (`htmlFor`/`id`), activa el autocompletado del navegador (`autocomplete`), muestra sugerencias de formato (`placeholder`) y marca los errores con `aria-invalid` y `aria-describedby`.
- Los errores se muestran bajo cada campo al enviar; los botones se deshabilitan mientras hay una petición en curso.

## Pruebas unitarias

71 pruebas en la carpeta `tests/`, todas aprobadas:

| Archivo | Qué prueba | Pruebas |
| --- | --- | --- |
| `validaciones.test.ts` | RUN, correo y contraseña | 23 |
| `registro.test.tsx` | Mostrar y ocultar contraseñas en el registro | 1 |
| `componentes.test.tsx` | Clases responsivas, botones del carrito, campo de formulario accesible | 10 |
| `filtros.test.tsx` | Filtros del catálogo y agregar al carrito con y sin sesión | 9 |
| `crud.test.tsx` | Mantenedor de productos: GET, POST, PATCH, DELETE y errores 409/503 | 7 |
| `cliente.test.ts` | Cabecera JWT, manejo de 400/401/403/204 y rutas REST de productos | 10 |
| `auth.test.tsx` | Login, logout, sesión al recargar, expiración y rutas por rol | 11 |

La capa `src/api` se simula con `vi.mock`, así las pruebas no necesitan el backend encendido.

## Estructura

```
src/
├── api/          Cliente REST y funciones por recurso
├── componentes/
│   ├── atomos/       Botones, input, avatar
│   ├── moleculas/    Campo de formulario, tarjetas, mapa
│   └── organismos/   Navbar, formularios, tablas, layouts
├── context/      AuthContext (sesión) y CartProvider (carrito)
├── data/         Validaciones, filtros y datos auxiliares
├── estilos/      Hojas de estilo por componente y tema
├── paginas/      Vistas públicas y de administración
└── rutas/        RutaProtegida
tests/            Pruebas unitarias (Vitest)
public/img/       Imágenes de productos y categorías
```
