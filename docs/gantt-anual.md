# Gantt anual de MineCAD

El planeador abre en **Gantt anual**. La tabla semanal, el plan mensual, el resumen anual y la comparación de reportes siguen disponibles en sus pestañas.

- **Año / Trimestre / Mes:** cambian la escala dentro del periodo elegido. Pulsar un mes acerca ese mes; Ver año completo restaura el periodo. Ir a hoy avisa si el día actual queda fuera del año elegido.
- **Listado:** agrupación por área/rebaje o tipo, grupos plegables, búsqueda y filtro de tipo. El divisor se arrastra o se ajusta con flechas del teclado. En una apertura desde celular se muestran inicialmente los grupos plegados; el calendario se desplaza horizontalmente y conserva los nombres a la izquierda.
- **Barras:** colores por tipo, interrupciones entre tramos, marcas de cambios de ritmo, extremos recortados y fechas reales del calendario. La cantidad sobre una barra corresponde a la parte visible del tramo; Alcance conserva el total programado de la obra. No representan avance real.
- **Detalle:** seleccionar una obra muestra fechas, cantidades, bloque/AgEq, grupo de recursos, antecedentes, sucesoras, ritmos y pausas. Las flechas de precedencia se muestran sin seleccionar una obra, entre el término de la precedente y el inicio de la sucesora. Al seleccionar una obra se destacan sus conexiones. Se reajustan al cambiar escala, agrupación o ancho del listado; se omiten los extremos fuera del periodo o de filas plegadas/filtradas. Escape cierra el detalle.
- **Comparación:** se superpone otro escenario de la misma mina o la versión guardada del escenario abierto, útil para contrastar un borrador incluso cuando solo existe un plan. La franja compara toneladas, metros y término del plan. Los totales corresponden al periodo elegido completo y no al filtro de filas.
- **Producción y recursos:** panel opcional con mineral a patio, metros o demanda y capacidad por grupo. Las cantidades de distinta unidad no se suman. La capacidad no configurada permanece Sin verificar; los límites mensuales o las capacidades disponibles se dibujan como contorno.

## Edición de escenarios

Editar borrador habilita el arrastre con ratón. Cada movimiento abre una propuesta calculada con el motor existente: fechas anteriores/nuevas, obras afectadas, distribución mensual y conflictos. Desde el detalle también se propone inicio mínimo, alcance y ritmo; en celular se utilizan estos controles explícitos. Un inicio mínimo puede quedar limitado por el comienzo del plan o sus precedencias.

Cancelar no modifica el plan. Aplicar modifica el borrador local y permite Deshacer/Rehacer (también Ctrl+Z / Ctrl+Y cuando el Gantt tiene foco). Se conservan hasta 40 cambios del Gantt durante la sesión. Cambiar de escenario, guardar una nueva revisión o realizar una edición desde otro editor reinicia ese historial para evitar restaurar datos incompatibles. El borrador se recupera con el mecanismo existente; el historial de deshacer no se conserva al cerrar la página.

Los programas con fechas de referencia y segmentos válidos, como el plan vigente de Santa María, conservan sus tramos. Desplazar una obra conserva sus duraciones e intervalos; cambiar alcance conserva su ritmo y cambiar ritmo conserva su alcance. Las sucesoras se desplazan cuando lo exige una precedencia afectada. La tabla fuente original se conserva como referencia. Las obras con pausas explícitas dentro de este tipo de programa se editan desde la tabla semanal. Los planes con autoajuste utilizan el motor de capacidad por disparos y sus límites de producción.

La simulación puede presentar conflictos: aplicar al borrador no certifica que el escenario sea viable. La propuesta muestra advertencias y capacidad no verificada cuando faltan parámetros. Guardar o eliminar en Google sigue requiriendo la cuenta autorizada. No hay guardados automáticos al arrastrar.

## Validación

`node tools/check.mjs` incluye las pruebas del modelo del Gantt. `tools/check-gantt-browser.cjs` verifica ambas minas, escalas, agrupación/búsqueda, referencia, detalle, cancelación/aplicación de propuestas, deshacer/rehacer, arrastre, divisor, gráficas, reportes y móvil. No realiza escrituras en Google.
