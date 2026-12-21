# Consulta pública de planeación

La página consulta `data/planning/latest.json` y el archivo JSON indicado allí. No abre Apps Script ni solicita una sesión de Google para consultar los planes o comparar escenarios. Las escrituras conservan el servicio privado, sus permisos y sus controles de revisión.

El navegador guarda el último corte verificado. En cada apertura o al pulsar **Actualizar base** comprueba el índice; reutiliza el JSON si no cambió. Si falla la red o llega un archivo inválido, conserva el corte anterior y avisa en pantalla. La fecha visible corresponde a la modificación de la fuente, no a la fecha de descarga. Esta caché guarda los datos; no garantiza abrir toda la aplicación sin conexión por primera vez.

## Actualizar el corte publicado

La publicación es un corte de Google Sheets, igual que el dashboard. **Los cambios en Sheets no se publican automáticamente con esta entrega.** Actualizar base consulta el último JSON publicado. El guardado autorizado conserva la lectura privada durante esa sesión para evitar sobrescribir un cambio recién guardado con un corte anterior.

1. Leer la fecha de modificación de la hoja autorizada y exportar sus valores sin formato a un archivo local con esta estructura:

   `{ "schemaVersion": 1, "sourceModifiedAt": "fecha ISO de Drive", "capturedAt": "fecha ISO de la lectura", "tables": { "nombre exacto de pestaña": [["encabezados"], ["valores"]] } }`

   Pestañas necesarias: Proyecto Unificación, Proyecto Santa María, Costos, Secciones, Equipos, Planes guardados y Valores y transporte. Leer todas las columnas ocupadas de Planes guardados, incluidos los fragmentos de Datos internos. No exportar las pestañas de respaldo. Confirmar que la fecha de modificación no cambió durante la lectura; si cambió, repetir la exportación completa.
2. Ejecutar `node tools/prepare-public-planning.mjs RUTA_EXPORTACION .`. Valida identidades y calcula los escenarios antes de preparar el corte. Rechaza una fuente anterior al corte vigente. Mantener la exportación de trabajo fuera del repositorio.
3. Ejecutar `node tools/check-public-planning.mjs` y `node tools/check.mjs`.
4. Publicar `data/planning/latest.json` y su nuevo archivo `planning-<huella>.json` juntos mediante el despliegue habitual. Conservar los cortes anteriores para visitantes con el índice anterior en memoria.

El primer corte contiene dos minas y cinco escenarios. No se alteraron los permisos de la hoja ni se publicaron credenciales. La automatización posterior puede ejecutar esta misma preparación con una identidad autorizada y publicar el resultado; necesita configurar esa identidad y el mecanismo de despliegue.
