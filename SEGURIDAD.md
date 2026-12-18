# Seguridad de Empanadas Real (borrador de la auditoría nocturna)

> Este archivo se completa en la última ronda. Aquí queda lo que el **servidor** debe validar,
> porque todo lo que el teléfono hace puede saltárselo alguien que le hable directo al servidor.

## Regla de oro
**El servidor nunca debe confiar en lo que manda el cliente.** Las comprobaciones del teléfono
(longitudes, formato, botones deshabilitados) solo ayudan al usuario; no protegen nada.

## Qué manda Haz tu pedido y qué debe validar el servidor

### `POST /pedido`
| Campo | Qué debe hacer el servidor |
|---|---|
| `items[].id` | Debe existir en el menú vigente y no estar agotado. Solo letras, números, `.`, `_`, `-` (máx. 80). |
| `items[].cant` | Entero de 1 a 500 (eventos: 1 a 200). Rechazar decimales, negativos, texto. |
| precios y total | **El cliente no los manda.** El servidor debe calcularlos siempre con los precios del menú. |
| `entrega` | Solo `recoger` o `domicilio`. Si es `domicilio`, comprobar que la tienda lo permite. |
| `pago` | Solo `efectivo` o `transferencia` (y que la transferencia esté activada). |
| `nota` | Texto, máx. 300. Guardarlo como texto; nunca como HTML. |
| `referencia` / `direccion` | Texto, máx. 150 / 200. |
| `ubicacion.lat/lng` | Números finitos: lat -90..90, lng -180..180. |
| `ubicacion.link` | **Solo `https` de Google Maps** (`maps.app.goo.gl`, `goo.gl`, `google.*`), sin usuario ni contraseña, máx. 300. Rechazar `javascript:` y cualquier otro. |
| `fecha`, `hora`, `personas` (eventos) | Fecha futura dentro del rango permitido, hora con formato válido, `personas` entero 1..5000. |
| `encargo` | Fecha y hora válidas y dentro del horario/anticipación. |
| `web` | Campo trampa: si trae algo, descartar el pedido en silencio (es un robot). |
| General | Límite de pedidos por cuenta/IP por hora; tamaño máximo del cuerpo (p. ej. 20 KB). |

### `POST /reparto/gasto` y `/reparto/gasto/foto` (delivery)
- `total`: número finito, mayor que 0 y menor que 5.000.000.
- `fecha`: no futura. `negocio` máx. 80, `nota` máx. 300, `categoria` de una lista cerrada.
- `id`: solo letras y números. Solo el delivery dueño del gasto puede cambiarlo.
- `foto`: debe ser `data:image/jpeg;base64,…`, máximo ~1,5 MB, y comprobar que de verdad es un JPEG.

### Menú publicado (`/menu`)
- `productos[].id`: solo letras, números, `.`, `_`, `-`.
- `productos[].fondo`: solo colores/degradados simples; rechazar `url(`, `@import`, `expression`, `;`, `{`, `}`.

### Cuentas y avisos
- Contraseña: mínimo 6, rechazar las fáciles; límite de intentos por teléfono **y** por IP.
- Los tokens deben caducar (180 días) y quedar inválidos al llamar `/cuenta/salir` y `/cuenta/borrar`.
- Cada ruta `/admin/*` y `/reparto/*` debe comprobar el **rol** en el servidor, no solo que haya sesión.
- CORS: permitir solo el dominio de las apps, no `*`.
- Las IP de seguridad se borran a las 24 horas (como dice la política de privacidad).
