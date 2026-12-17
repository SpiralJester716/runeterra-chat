# Runeterra — Ecos del Nexo

Proyecto Integrador 3 · ComicSansCon · SPA educativa de fans de League of Legends, no afiliada a Riot Games.

**[Abrir Runeterra en Vercel](https://runeterra-chat.vercel.app/)** · [Repositorio](https://github.com/SpiralJester716/runeterra-chat) 

## Qué hace

Permite conversar con tres campeones mediante Google Gemini: Xayah (rebelde, directa y protectora de los vastaya), Yasuo (reflexivo, errante y reservado) y Jinx (irreverente, enérgica y caótica). Cada uno tiene un prompt del sistema independiente y una conversación propia. Las respuestas son generadas por IA y pueden contener errores de lore.

- SPA con History API (`pushState`, `replaceState`, `popstate`), sin frameworks de UI.
- Vistas `/home`, `/chat` y `/about`. La galería de personajes está en Inicio.
- CSS mobile-first, Grid/Flexbox, breakpoints de 640 y 1024 px.
- Chat con mensajes diferenciados, estado de escritura animado, errores, autoscroll, Enter para enviar, Shift+Enter para nueva línea, horarios y copia de respuestas.
- Historial por personaje en memoria y `localStorage`, restauración al recargar, indicador y borrado individual. Solo se guardan turnos completos; si falla un envío, el texto vuelve al campo de escritura.
- Modo oscuro/claro y selección de campeón persistentes.
- Backend Vercel con clave privada de Gemini y validación de personaje, roles y tamaño de petición.

## Ejecutar localmente (Windows / macOS / Linux)

Usá Node.js 22.12 o posterior con npm. En Windows podés abrir `Iniciar-demo.cmd` después de descomprimir el proyecto. La primera instalación requiere Internet. Desde una terminal en la carpeta del proyecto también podés ejecutar

```bash
npm ci
npm run demo
```

En el chat, elegí una sugerencia y presioná Enter. El modo **DEMO · SIN IA** tiene nueve respuestas de ejemplo, tres por personaje. Usa almacenamiento de sesión separado y funciona sin cuenta de Vercel ni clave. Para cambiar de modo, detené el servidor con Ctrl+C.

### Conversaciones con Gemini

1. Ejecutar `npm ci` si aún no se instalaron las dependencias.
2. Crear una clave en [Google AI Studio](https://aistudio.google.com/apikey). Copiar `.env.example` a `.env` (en PowerShell: `Copy-Item .env.example .env`; en Bash: `cp .env.example .env`). Completar el archivo local:

   ```dotenv
   GEMINI_API_KEY=tu_clave_real
   GEMINI_MODEL=gemini-3.1-flash-lite
   ```

   El modelo puede cambiarse por otro modelo de texto disponible en la cuenta que admita `generateContent`. Nunca subir `.env` ni usar prefijo `VITE_` para la clave.

3. Ejecutar `npm run dev` y abrir la URL que muestra la terminal. Vite carga la función de la API en el servidor local. Reiniciar el proceso si cambia la clave. Para probar el paquete compilado, ejecutar `npm run build` y luego `npm run preview`. Para verificar la integración específica de Vercel, usar `npx vercel dev` con la cuenta vinculada.

## Tests unitarios

```bash
npm test
```

La suite de Vitest registra 19 casos sobre normalización de rutas, limpieza, parseo, roles, Fetch simulado, persistencia, recuperación ante errores, bloqueo de envíos y validación del proxy. No requiere clave ni acceso a Gemini. Alternativa sin dependencias, ejecuta los mismos casos con `node:test`:

```bash
npm run test:offline
```

**Verificación local.** Pasaron los 19 casos en Vitest y en Node, la compilación de Vite y las pruebas de navegación en Chromium. Los resultados locales y de producción están en [VERIFICACION.md](docs/VERIFICACION.md).


## Arquitectura

```text
index.html                HTML de entrada de Vite
src/
  app.js                  vistas y routing
  chat.js                 estado, historial y Fetch
  characters.js           metadatos de campeones
  utils.js                validación y transformación
  styles.css              estilos responsive
api/
  functions.js            handler HTTP y proxy Gemini
server/
  prompts.js              instrucciones privadas de personajes
tests/                   Vitest y casos compartidos con Node
.github/workflows/       integración continua
docs/                    capturas de la interfaz
.env.example              variables sin secretos
vercel.json               reescrituras SPA y tiempo de ejecución
```

Flujo: formulario → estado del chat → `POST /api/functions` → validación → Gemini `generateContent` → parseo de texto → respuesta JSON → renderizado. Se envían todos los turnos completados más el mensaje actual; el saludo inicial es solo visual. Los mensajes de usuario usan rol `user` y las respuestas de IA se convierten a `model`. El servidor elige el prompt por ID, no acepta prompts de sistema enviados por el cliente. Se muestran textos mediante `textContent`, sin interpretar HTML del usuario o de Gemini.

La temperatura 0.8 permite variación de tono; `maxOutputTokens` limita la generación, aunque el prompt pide 1–4 frases. No son parámetros de longitud garantizada. Se manejan errores 429, de red y configuración, además de respuestas vacías. Se limitan mensajes, número de turnos y tamaño total, pero no existe un rate limiter distribuido: para un sitio público con tráfico real configurar protección y cuotas en Vercel/Google antes de difundirlo. No ingresar datos sensibles: el historial se envía al proveedor y se conserva localmente hasta borrarlo.

## Integración continua

El workflow de GitHub Actions instala dependencias, ejecuta Vitest y compila el proyecto en cada push o pull request. No requiere la clave de Gemini.

## Despliegue

Vercel despliega la rama main. La función prioriza GEMINI_API_KEY en las variables de producción y usa Gemini 3.1 Flash-Lite. Sin clave intenta Vercel AI Gateway mediante OIDC, que requiere acceso habilitado en el equipo. Tras cambiar las variables hay que volver a desplegar.

La [demo de respuestas escritas](https://runeterra-chat.vercel.app/chat?demo=1) funciona sin proveedor y tiene un historial separado.

## Capturas

Las siguientes capturas son de la interfaz renderizada con Chromium offline y respuestas de prueba, no de Gemini real ni de un despliegue Vercel.

| Inicio (desktop 1440) | Chat (desktop 1440) |
| --- | --- |
| ![Inicio](docs/home-desktop.png) | ![Chat](docs/chat-desktop.png) |

| Chat (tablet 768) | Chat (móvil 390) |
| --- | --- |
| ![Tablet](docs/chat-tablet.png) | ![Móvil](docs/chat-mobile.png) |

[Inicio móvil](docs/home-mobile.png) · [Inicio tablet](docs/home-tablet.png) · [Acerca de](docs/about-desktop.png)

## Uso de inteligencia artificial

Se utilizó ChatGPT como apoyo para desarrollar la SPA a partir de la consigna del Proyecto Integrador 3. La consulta incluyó los requisitos de routing, diseño responsive, integración con Gemini, pruebas y funcionalidades adicionales.

La asistencia de IA se aplicó a la organización del código, el manejo del estado del chat, la integración con la API y la generación de casos de prueba. Las principales decisiones de implementación fueron:

- **JavaScript modular:** separar las vistas y el routing de la lógica del chat y las funciones utilitarias.
- **History API:** mantener las URLs de cada vista y gestionar la navegación del navegador sin recargas.
- **Vercel Functions:** realizar las solicitudes a Gemini desde el servidor, con la clave en una variable de entorno.
- **Historial por personaje:** conservar los turnos completos y enviar el contexto en cada solicitud.
- **Tests con Fetch simulado:** comprobar el procesamiento de respuestas y los errores sin depender de la red ni consumir cuota.

El prompt común de los personajes indica, entre otras cosas: «Respondé en el idioma del usuario, en primera persona y en 1 a 4 frases breves» y «Mantené el contexto de la conversación». Cada campeón agrega instrucciones sobre personalidad, tono y conocimiento de su historia. Xayah es directa y orgullosa, Yasuo es reflexivo y reservado, y Jinx es enérgica e irreverente. Los prompts completos están en `server/prompts.js`.

En producción se comparó el tono de los tres personajes. Xayah mantuvo la referencia a Rakan cuando se preguntó por él sin repetir el nombre. En su primera respuesta lo confundió brevemente con un humano. Se agregó su origen vastaya al prompt para reducir ese error.

## Referencias

- [Gemini API: generateContent](https://ai.google.dev/api/generate-content)
- [Modelos de Gemini](https://ai.google.dev/gemini-api/docs/models)
- [Vite en Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vitest](https://vitest.dev/guide/)

Los personajes y el universo pertenecen a Riot Games. Los motivos geométricos de esta interfaz se construyeron con CSS, sin imágenes externas.
