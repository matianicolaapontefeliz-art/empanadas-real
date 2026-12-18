# Seguridad de Empanadas Real

Auditoría de seguridad hecha el 18 de diciembre de 2026 sobre las dos apps
(**Ventas y gastos** = `index.html`, **Haz tu pedido** = `pedir/`). Se revisó solo el código de este
repositorio. **El servidor no está aquí y no se probó**: lo que debe hacer está en la sección «Pendiente en el servidor».

## 1. Lo que se encontró y se arregló

| # | Problema | Gravedad | Arreglo | Dónde |
|---|---|---|---|---|
| 1 | Un cliente que le hable directo al servidor podía guardar un «enlace de mapa» `javascript:…`; al tocar «Cómo llegar» el administrador o el delivery ejecutaba el código del atacante (robo de sesión). | **Alta** | `mapaOk()`: solo `https` de Google/goo.gl, sin usuario ni contraseña. | ambas apps |
| 2 | `onclick="f('${esc(x)}')"` era escapable: el navegador deshace `&#39;` antes de ejecutar el JavaScript. Probado en Chromium: ejecutaba código. | Media | `ja()` = `esc(JSON.stringify(x))` en todos los `onclick` con datos. | ambas apps |
| 3 | Un aviso (push) con una URL externa abría ese sitio al tocar la notificación. | Media | `urlPropia()`: solo páginas de la propia app. | `sw.js`, `pedir/sw.js` |
| 4 | El «fondo» de cada producto iba sin filtrar dentro de un `style`. | Media | `fondoOk()`: solo colores y degradados simples. | `pedir/index.html` |
| 5 | «Salir de mi cuenta» dejaba en el teléfono los pedidos con sus claves, la ubicación y los hábitos de compra (teléfonos compartidos). | Media | Se borran al salir. | `pedir/index.html` |
| 6 | El número de quien escribe por WhatsApp se imprimía sin `esc()` en la bandeja. | Baja | `esc()` y `closest()` en lugar de selectores armados con el dato. | `index.html` |
| 7 | Fotos de facturas sin límite de tamaño ni de tipo antes de leerlas. | Baja | Solo imágenes, máximo 30 MB. | `pedir/index.html` |
| 8 | Personas de un evento y total de un gasto sin tope real; textos sin recortar al enviar. | Baja | Topes (5000 personas, RD$5.000.000) y recortes. | `pedir/index.html` |
| 9 | Borrar la cuenta desde la web no cancelaba los avisos del teléfono. | Baja | Se cancelan. | `pedir/borrar-cuenta.html` |
| 10 | Faltaban términos y condiciones y un consentimiento explícito; la política no mencionaba datos del delivery ni a Google Maps. | Legal | Nueva `terminos.html`, casilla «18 años + términos + privacidad», política corregida. | `pedir/` |

**Ya estaba bien** (no se tocó): CSP en todas las páginas, protección contra iframes, `esc()` en todos los textos de
clientes, validación estricta de fotos del delivery, `rel="noopener"` en todos los enlaces, `id` de productos filtrados,
la app no manda precios ni totales, el caché del service worker no guarda datos privados, no hay secretos en los 57
commits del historial, y las fotos se re-codifican (se pierde el GPS de la foto).

## 2. Pendiente en el SERVIDOR (lo más importante)

> El repositorio es **público**: cualquiera lee el código y puede hablarle al servidor sin usar tu app.
> **El servidor nunca debe confiar en lo que manda el cliente.** Las comprobaciones del teléfono solo ayudan a la gente honesta.

Prioridad alta:
- [ ] **Calcular siempre los precios y el total en el servidor** con el menú vigente (el cliente solo manda `id` y `cant`).
- [ ] **Validar `ubicacion.link`**: `https` de Google Maps (`maps.app.goo.gl`, `goo.gl`, `google.*`), sin `user@`, máx. 300. Rechazar `javascript:`.
- [ ] **Roles en cada ruta**: `/admin/*` y `/reparto/*` deben comprobar el rol en el servidor, no solo que haya sesión.
- [ ] **Límite de intentos de contraseña** por teléfono **y** por IP, y límite de pedidos por cuenta/IP por hora.
- [ ] **Tokens**: que caduquen (180 días) y queden inválidos al salir y al borrar la cuenta.
- [ ] **CORS**: permitir solo el dominio de las apps, nunca `*`.

Prioridad media:
- [ ] Validar `id` (solo letras, números, `.`, `_`, `-`), cantidades (1–500; eventos 1–200), `personas` (1–5000), fechas y horas.
- [ ] Fotos: JPEG real, máximo ~1,5 MB; que solo el dueño del gasto vea y cambie su foto.
- [ ] Menú: validar `fondo` al guardar (rechazar `url(`, `@import`, `;`, `{`, `}`).
- [ ] Tamaño máximo del cuerpo de cada petición (p. ej. 20 KB; fotos aparte).
- [ ] Campo trampa `web`: si trae algo, descartar el pedido en silencio.
- [ ] Notificaciones con textos cortos (sin dirección ni nombre completo: se ven con el teléfono bloqueado).
- [ ] Borrar las IP guardadas a las 24 horas (la política de privacidad lo promete).
- [ ] Mensajes de error iguales para «teléfono no existe» y «contraseña mala» (evita saber quién tiene cuenta).

Los detalles campo por campo están en la sección siguiente.

## 3. Detalle de lo que el servidor debe validar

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

## Secretos y repositorio público (ronda 7)

- **El repositorio es público**: cualquiera puede leer todo el código, incluidas las rutas del servidor que usa la app. Por eso el servidor debe validar todo (ver arriba).
- Revisé los 57 commits del historial: **no hay claves, tokens, contraseñas, correos ni llaves privadas**. Los únicos teléfonos son los de WhatsApp del negocio (públicos a propósito).
- `whatsapp-servidor/` y `copias anteriores/` están en `.gitignore` y **nunca estuvieron en el historial**.
- Añadí al `.gitignore`: `.env`, `.dev.vars`, `*.pem`, `*.key`, `wrangler.toml`, etc., para que una clave del servidor no se suba por accidente.
- Three.js es la r159 (2023), cargada solo desde tu dominio y sin modelos de terceros: sin riesgo práctico. Conviene actualizarla de vez en cuando.
- **Revisa tú:** las fotos de `capturas/` deben mostrar solo datos de ejemplo. En `capturas/foto-app-pc-2.jpg` sale un pedido de «Carmen Rosario» con un teléfono: confirma que no es una persona real; si lo es, cambia la foto.
- Si algún día se sube un secreto por error: **rótalo de inmediato** (cambia la clave en el servicio) aunque lo borres del repositorio, porque el historial público ya lo habría copiado.

## Caché y privacidad en el teléfono (ronda 8)

- Los service workers solo guardan archivos de la propia app (páginas, fuentes, iconos). El menú, los pedidos y las cuentas van directo al servidor y **no se guardan en caché**. `version.json` tampoco.
- «Salir de mi cuenta» borra pedidos, ubicación, hábitos y nota del teléfono (ronda 3). «Borrar mi cuenta» borra todo el almacenamiento y cancela los avisos, tanto desde la app como desde `borrar-cuenta.html` (corregido en la ronda 8).
- Los datos personales no van en URLs: solo el código del pedido en el `#` (que el navegador no envía al servidor) y `Referrer-Policy: no-referrer`. No hay `console.log` con datos.
- Los mensajes de `wa.me` llevan nombre, teléfono y dirección **a propósito** (del administrador al delivery); la política de privacidad ya lo explica.
- Las notificaciones pueden verse en la pantalla bloqueada: el servidor debe poner textos cortos («Tu pedido está listo»), sin dirección ni nombre completo.

## Coherencia legal: lo que DEBES confirmar tú (ronda 9)

Los textos de `pedir/terminos.html` y `pedir/privacidad.html` ya coinciden con lo que hace el código
(ubicación solo al tocar un botón, SMS solo con el número, avisos solo si se activan, borrar cuenta, mayores de 18).
Pero hay cosas que **solo el negocio puede confirmar**, y que no puedo comprobar desde el código:

1. **ITBIS y comprobante fiscal (DGII).** La app muestra los precios sin desglosar ITBIS y no emite comprobante.
   Los términos dicen «si necesitas comprobante fiscal, pídelo por WhatsApp». **Confirma con tu contador**
   que estás inscrito, si tus precios ya incluyen ITBIS, y si debes dar NCF/e-CF en cada venta.
   Si no puedes darlo, **quita esa frase** de los términos (punto 3).
2. **Cobros extra.** El total de la app es solo productos (sin delivery ni propina). Los términos dicen que cualquier
   cobro adicional se avisa antes de aceptar. Asegúrate de que sea cierto en tu forma de trabajar.
3. **Cuenta de transferencia, zonas de entrega y horario:** confirma que lo que dicen los términos coincide con la realidad.
4. **Registro de datos personales:** la Ley 172-13 puede exigir obligaciones adicionales según el volumen de datos;
   consúltalo con un abogado local.
5. **Google Maps embebido:** el iframe usa `referrerpolicy="no-referrer-when-downgrade"` y Google recibe coordenadas e IP.
   Está dicho en la política (punto 5). No lo cambié porque no pude probar que el mapa siga cargando sin referrer.

## Checklist manual (para ti, en orden)

1. [ ] **Fusionar el PR #2** en `main` para publicar todo (apps 1.37 y Haz tu pedido 1.43). Espera 1–2 minutos y abre la app para que se actualice.
2. [ ] **Probar** en tu teléfono: crear una cuenta de prueba (se pide marcar la casilla), hacer un pedido, abrir «Cómo llegar» y salir de la cuenta.
3. [ ] **ITBIS y comprobante fiscal** con tu contador; si no puedes dar comprobante, quita esa frase de `pedir/terminos.html`.
4. [ ] **Pasar la sección 2 a quien maneja tu servidor** (carpeta `whatsapp-servidor/`) y marcar lo hecho.
5. [ ] **Cambiar la foto** `capturas/foto-app-pc-2.jpg` si el cliente «Carmen Rosario» y su teléfono son reales (el repo es público).
6. [ ] **Rotar cualquier clave** que alguna vez hayas pegado en un chat o archivo, por si acaso (Twilio, Cloudflare, VAPID privada).
7. [ ] **Activar la verificación en dos pasos** en tu cuenta de GitHub, Cloudflare y Twilio: quien controle esas cuentas controla la app.
8. [ ] **Hacer copias de seguridad** (Configuraciones → copia) y guardarlas fuera del teléfono.
9. [ ] Repetir esta revisión cada vez que añadas una función que muestre datos de clientes o reciba archivos.

## Reglas para recordar al programar

- **Todo dato de fuera es hostil**: nombres, notas, enlaces, números, fondos, fotos, avisos, mensajes de WhatsApp.
- **Escapa según el lugar**: `esc()` para texto HTML, `ja()` dentro de `onclick`, filtro propio en `style` y en URLs.
- **Valida en el servidor**; el teléfono solo ayuda al usuario.
- **Al cambiar un archivo con un script, lee primero y escribe después** (esta noche un script vació 4 archivos por hacerlo al revés; se detectó y se reparó antes de publicar).
