# Planeador de producción de mina

Módulo MineCAD extraído de `MineCAD-Apps/reporte-operativo-mina`, revisión `bb6b2d7c37b1c3545cdfd20c21836fda02f6677f`.

Incluye programación semanal, plan mensual, resumen anual, comparación de planes, capacidad, rendimientos, insumos, cuadrillas e impresión PDF. `index.html` abre directamente el planeador; se conserva `planeacion.html` por compatibilidad.

## Desarrollo

Requiere Node.js 22 o posterior. No necesita instalar paquetes.

```sh
npm run check
npm start
```

El servidor local permite revisar la interfaz en `http://localhost:8080`. El acceso a datos requiere el origen autorizado de producción: la conexión actual no admite localhost. No hay modo de datos de demostración ni se han copiado datos privados al repositorio.

## Conexión y datos

`planning-config.mjs` conserva la URL `/exec` vigente de Apps Script y el origen autorizado `https://minecad-apps.github.io`. Un repositorio nuevo publicado bajo esa misma organización conserva el origen aunque cambie la ruta y puede reutilizar ese servicio sin cambiar el protocolo de conexión.

La separación es del código y su publicación. Los planes, catálogos y permisos de Google siguen en el servicio y la hoja existentes. Guardar o eliminar planes afecta esa misma base. El código fuente de ese servicio de planeación no estaba en la revisión de GitHub utilizada; el `Code.gs` del repositorio completo corresponde al módulo operativo y se excluyó.

Los borradores del navegador conservan las claves originales `minecad.planning.*`, de modo que se pueden recuperar desde el mismo origen. También se comparten con la versión anterior mientras ambas se utilicen.

## Publicación en GitHub Pages

1. Crear `MineCAD-Apps/planeador-produccion-mina` y subir la rama `main`.
2. En Settings → Pages, seleccionar **Deploy from a branch**, `main`, carpeta `/ (root)`.
3. Abrir `https://minecad-apps.github.io/planeador-produccion-mina/` después de que termine la publicación.
4. Autorizar Google si se solicita y comprobar carga de minas y planes, comparación e impresión.
5. Validar un guardado con un plan de prueba antes de cambiar el enlace del menú de la plataforma al nuevo módulo.

No se ha modificado ni retirado la versión de la plataforma. Si se usa otro dominio u organización, hay que autorizar el nuevo origen en el servicio Apps Script y actualizar `parentOrigin`; cambiar solo el frontend no basta.

## Alcance de la extracción

`docs/origen.json` registra la revisión y SHA-256 originales. Los módulos de cálculo y conexión se copiaron sin cambios. Solo se adaptaron los enlaces de cabecera para que la navegación permanezca dentro de este módulo y se añadió su entrada principal.

No incluye captura operativa, reportes diarios, dashboard, voladuras, planos, administración ni el visor semanal `planeacion-programacion.html`, que depende del módulo operativo. El historial anterior permanece en el repositorio de origen; este repositorio comienza con la extracción.

`npm run check` verifica sintaxis, referencias locales, integridad de los módulos y un escenario de programación con precedencia y pausa. Incluye pruebas de conciliación entre los barrenos de insumos y de cuadrillas. No sustituye la verificación autenticada contra Google.

## Corrección de barrenos del 28-nov-2026

Cuadrillas toma el número de barrenos calculado por Insumos para cada obra y mes. Se elimina la equivalencia de una tonelada por barreno en Tumbe y el recálculo independiente con 1.5 m para los avances. Insumos conserva la distinción entre avance efectivo y disparos completos. La reserva de turnos por desborde se aplica después, sin alterar los barrenos físicos ni el programa.

Si faltan barrenos válidos, la demanda de barrenación queda pendiente. Los rendimientos siguen siendo 50 barrenos/turno para frentes y Tumbe, y el rendimiento configurado para contrapozos. El cálculo de personal compartido y la integración del vaciado de Santa María son cambios separados.

`docs/origen.json` conserva los hashes originales de la extracción; `docs/revisiones.json` registra los módulos modificados por esta corrección.

## Planes separados por mina

El selector Mina / proyecto filtra los escenarios por `mineId`. La mina elegida se conserva en la dirección y en el navegador, y cada mina tiene su propio borrador. Si falla un cambio de proyecto, se restaura la mina anterior junto con su reporte. Los nuevos planes de un proyecto heredan los parámetros de su escenario base cuando existen.

Santa María se carga desde la base privada de Google, sin datos operativos incluidos en este repositorio. Su escenario base conserva el detalle diario importado mediante segmentos y su firma de cálculo. El tipo Vaciado expresa toneladas existentes a retirar y usa la recuperación de `workModels` para separar material movido y mineral producible; no genera barrenos ni sostenimiento. `mineSettings` conserva jornada, flota, rutas, calendario fuente y advertencias. El total de cuadrillas compartidas suma turnos antes de redondear y usa la ventana de trabajo del escenario.

El programa base sigue siendo preliminar: los picos diarios y las restricciones de acarreo necesitan resolverse antes de considerarlo ejecutable. El ajuste automático con tope mensual reserva el mineral del Desarrollo y distribuye el presupuesto restante entre Tumbe y Vaciado según prioridades. El Vaciado consume presupuesto por su fracción de mineral producible y conserva el tonelaje físico para acarreo; no genera barrenos. La recuperación debe estar definida entre 0 y 100%.

## Plata equivalente por zona

`mineSettings.gradeCatalog` contiene los valores de AgEq por mina, veta y zona; `workModels[obra].gradeZoneId` vincula cada obra con una zona explícita del archivo de origen. Los valores operativos permanecen en la base privada. El catálogo del servicio también puede proporcionar `zones[].agEq`; los valores históricos de Unificación se mantienen como respaldo.

El visor muestra la zona asignada y su AgEq en los reportes, y el catálogo en Datos de la mina. Los promedios usan toneladas de mineral producible: el vaciado aporta su tonelaje recuperable y el tepetate no aporta mineral. Una zona sin AgEq deja el promedio pendiente en vez de asignar cero o extrapolar por nivel. Cambiar de escenario restaura los valores de su proyecto antes de aplicar su catálogo para evitar que se arrastren leyes de otro plan.

Los rendimientos fechados conservan su vigencia al aplicar el tope: un remanente pequeño importado como último ritmo también afecta al material diferido. Si impide terminar el programa dentro del horizonte de cálculo, se indica la obra, su pendiente y su ritmo final para que se revise; no se aumenta automáticamente el rendimiento.

La consulta usa un JSON público con caché y no requiere iniciar sesión en Google. Consulta [publicación y actualización de los cortes](docs/consulta-publica.md).

El planeador abre en [Gantt anual interactivo](docs/gantt-anual.md), con escalas, agrupación, comparación y edición de borradores con vista previa.
