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

## Validación pendiente en producción

1. Repositorio conectado y web publicada en https://runeterra-chat.vercel.app/.
2. Configurar la clave de Gemini en Vercel y revisar las cuotas antes de compartir el enlace.
3. Abrir la URL del despliegue y probar los tres personajes. Preguntar a Xayah por Rakan y después «¿Qué admirás de él?» para comprobar el contexto. Comparar cómo describen la libertad los tres campeones.
4. Comprobar en Red que el navegador llama a /api/functions sin enviar credenciales de Gemini. Recargar directamente /chat y /about.
5. Verificar la disponibilidad de Gemini en el despliegue final.
