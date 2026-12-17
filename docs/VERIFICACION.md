# Verificación del 17 de diciembre de 2026

| Prueba local | Resultado |
| --- | --- |
| Vitest 3.2.7 y Node 24.24.0 | Los mismos 19 casos pasaron en ambos entornos |
| Vite 6.4.6 | Compilación correcta |
| Chromium a 390, 768 y 1440 px | Las tres vistas entran en el ancho de pantalla |
| Rutas | Atrás, adelante y recarga directa de Chat y Acerca de correctos |
| Demo local | Sugerencia, Enter, indicador de escritura, copia al portapapeles, cambio de campeón y borrado verificados |
| Versión compilada | Sin clave, la API devolvió el error de configuración y el chat recuperó el borrador. Con respuesta simulada, el historial persistió al recargar |
| Proxy | Fetch simulado para verificar clave en cabecera, prompt, formato, cuota y errores |

## Validación en producción

El [repositorio](https://github.com/SpiralJester716/runeterra-chat) está conectado a [Vercel](https://runeterra-chat.vercel.app/chat). Se configuró GEMINI_API_KEY como secreto de producción y se probó la API directa de Google Gemini desde la función del servidor.

| Prueba | Resultado |
| --- | --- |
| Yasuo | Respondió a un saludo informal escrito libremente. |
| Xayah | Habló de Rakan y conservó el referente en una segunda pregunta. Se reforzó el dato de que ambos son vastaya en el prompt. |
| Jinx | Describió Zaun con su estilo propio. La respuesta se conservó al recargar la ruta /chat. |
| Historial | Al regresar a Yasuo reapareció la conversación anterior sin mensajes de los otros campeones. |

El servicio depende de la cuota de la API de Google. La demo opcional con ejemplos escritos usa almacenamiento de sesión independiente.
