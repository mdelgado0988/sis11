# Comentarios de integración para la migración

## Objetivo

Documentar los puntos de revisión y las reglas de transformación necesarias para validar la migración de información desde SIS9 hacia SIS11.

## 1. Borderó

### 1.1 Fiscal number en pólizas y movimientos

- **Hallazgo:** Actualmente, las pólizas y los movimientos se están emitiendo sin un `fiscalNumber`.
- **Fuente en SIS9:** `adrecibos.crecibo`.
- **Acción requerida:** Migrar el valor de `adrecibos.crecibo` como `fiscalNumber` para las pólizas y movimientos que correspondan.
- **Validación adicional:** Evaluar la relación con la columna `Bill` de la tabla `endosos`. La información de `Bill` deberá migrarse utilizando el valor de `adrecibos.crecibo`.

### 1.2 Registros de la tabla Bill

- **Hallazgo:** No se identificaron registros en la tabla `Bill`.
- **Riesgo:** Algunas vistas podrían generar errores o mostrar información incompleta al esperar registros de esta tabla.
- **Acción requerida:** Evaluar si los registros de `Bill` pueden reconstruirse durante la migración, utilizando la información disponible en SIS9, para garantizar la compatibilidad con las vistas de SIS11.

## 2. Morosidad

### 2.1 Número de recibo

- **Hallazgo:** Los recibos no existen en la información migrada; específicamente, no está disponible el número de recibo.
- **Fuente en SIS9:** `adrecibos.crecibo`.
- **Acción requerida:** Trasladar `adrecibos.crecibo` como número de recibo en la información de morosidad.
- **Nota:** Este punto también aplica al proceso de migración del borderó y debe resolverse de forma consistente en ambos contextos.

### 2.2 Vigencias y zona horaria

- **Hallazgo:** Se identificaron vigencias incorrectas debido a diferencias de zona horaria.
- **Regla de origen:** Las fechas almacenadas en SIS9 deben interpretarse considerando la zona horaria de Panamá.
- **Regla de destino:** Las fechas deben persistirse en SIS11 en UTC.
- **Conversión requerida:** Al migrar las fechas desde SIS9 hacia UTC, sumar 5 horas a la fecha y hora de origen.
- **Validación:** Verificar especialmente las fechas de inicio y finalización de las vigencias para evitar desplazamientos de día u hora.

## 3. Emisión

### 3.1 Objeto asegurado `DISTREA`

- **Hallazgo:** El objeto `DISTREA` no se está creando durante la migración.
- **Acción requerida:** Crear el objeto `DISTREA` en los objetos asegurados de cada póliza que corresponda.
- **Importancia:** `DISTREA` es el formulario utilizado para revisar el reaseguro de la póliza y debe estar disponible en SIS11.

### 3.2 Valor de nuevo y límite de tarifas

- **Póliza afectada:** `AU-NICO1-073798-0`.
- **Hallazgo:** El valor de nuevo existe en SIS9, pero no se muestra en la emisión de SIS11.
- **Acción requerida:** Validar que el valor de nuevo se migre y se visualice correctamente en SIS11.
- **Hallazgo adicional:** La opción de límite de tarifas, identificada como `hiddenCobtar`, no se muestra en la emisión.
- **Acción requerida:** Revisar la migración y la lógica de visualización de `hiddenCobtar`.

### 3.3 Tipo de recibo en contactos y emisiones

- **Regla requerida para contactos:** Todos los contactos deben tener un valor por defecto en `receiptTypeCode`.
- **Valor por defecto:** `1` — Recibo.
- **Regla requerida para emisiones:** Todas las emisiones también deben registrar `receiptTypeCode` con el valor por defecto `1` — Recibo.
- **Validación:** Confirmar que el valor se aplique cuando SIS9 no proporcione un tipo de recibo y que no sobrescriba valores válidos existentes.

### 3.4 Canal de ventas

- **Póliza afectada:** `AP-EG1-010042-0`.
- **Hallazgo:** El canal de ventas no se muestra en SIS11.
- **Fuente en SIS9:** `ofpolizas.cventa`.
- **Destino en SIS11:** Campo `channel` — Canal de Ventas.
- **Acción requerida:** Validar que el valor de `ofpolizas.cventa` se traslade correctamente al campo `channel`.

### 3.5 Observación y producto

- **Póliza afectada:** `AP-EG1-010042-0`.
- **Hallazgo:** En el objeto asegurado no se muestra el valor de observación.
- **Fuente en SIS9 para observación:** `cvcerti.xobserva`.
- **Acción requerida:** Validar que `cvcerti.xobserva` se migre y se visualice en el objeto asegurado de SIS11.
- **Hallazgo adicional:** El producto tampoco se puede visualizar, aunque es un dato importante.
- **Fuente en SIS9 para producto:** `adpoliza.cprog`.
- **Acción requerida:** Validar que `adpoliza.cprog` se migre correctamente y quede disponible para su visualización en SIS11.

## 4. Criterios generales de validación

1. Para cada campo indicado, confirmar la correspondencia entre la fuente en SIS9 y el destino en SIS11.
2. Validar tanto la persistencia en base de datos como la visualización en las vistas y formularios correspondientes.
3. Revisar los casos específicos de póliza indicados y confirmar que el comportamiento sea consistente para el resto de las pólizas migradas.
4. Registrar cualquier transformación aplicada, especialmente la conversión de fechas a UTC y la asignación de valores por defecto.
5. Verificar que los datos reconstruidos, como los registros de `Bill`, mantengan las relaciones necesarias con pólizas, endosos, recibos y movimientos.

## 5. Mapeo de objetos asegurados SIS9 a SIS11

### Regla general

- Los datos deben guardarse dentro de `InsuredObject.jValues` del objeto asegurado correspondiente.
- El objeto asegurado se identifica por `ObjectDefinition.code`.
- Los valores de catálogos deben conservar su código SIS9 cuando el campo SIS11 sea un selector; la descripción se obtiene del catálogo de SIS11.

### 5.1 Automóvil

- **WUC SIS9:** `wucDTAutomovil`
- **ObjectDefinition SIS11:** `DTAUT`

| Campo SIS9 | Campo SIS11 | Regla |
|---|---|---|
| `vhofcert/vhcerti.ccerti` | `txtCertificado` | Trasladar el número de certificado. |
| `vhofcert/vhcerti.xsercar` | `tbseriechasis` | Copiar el valor. |
| `vhofcert/vhcerti.xnprestamo` | `tbnumprestamo` | Copiar el número de préstamo. |
| `vhofcert/vhcerti.cmarca` | `cmbMarca` | Mantener el código de marca SIS9 homologado con SIS11. |
| `vhofcert/vhcerti.xsermot` | `tbseriemotor` | Copiar el valor. |
| `vhofcert/vhcerti.ctipo` | `cmbtipo` | Mantener el código homologado. |
| `vhofcert/vhcerti.cmodelo` | `cmbModelo` | Mantener el código homologado. |
| `vhofcert/vhcerti.xplaca` | `tbplaca` | Copiar el valor. |
| `vhofcert/vhcerti.cagrupa` | `cmbUsoAuto` | Homologar el código de uso del vehículo. |
| `vhofcert/vhcerti.cano` | `txtAnioAuto` | Copiar el año. |
| `vhofcert/vhcerti.xvin` | `tbVIN` | Copiar el VIN. |
| `vhofcert/vhcerti.itipotrans` | `txtTransmision` | Homologar el valor de transmisión. |
| `vhofcert/vhcerti.xcolor` | `txtColorAuto` | Copiar el color. |
| `vhofcert/vhcerti.qcilindros` | `cmbCilindrosAuto` | Homologar el valor del catálogo. |
| `vhofcert/vhcerti.qpuestos` | `txtPuestosAuto` | Copiar la cantidad de puestos. |
| `vhofcert/vhcerti.mvalor` | `txtSA` | Usar como suma asegurada del objeto. |
| `vhofcert/vhcerti.mvalor_n` | `txtValorNuevo` | Validar que el campo exista en la definición vigente; si no existe, documentar la pérdida o crear el campo. |
| `vhofcert/vhcerti.xobserva` | `tbextras` | Copiar como descripciones extras. |
| `vhofcert/vhcerti.qpuertas` | — | No se identificó un campo equivalente visible en SIS11; validar si debe agregarse. |

### 5.2 Incendio

- **WUC SIS9:** `wucDTIncendio`
- **ObjectDefinition SIS11:** `DT_INCENDIO_V3`

| Campo SIS9 | Campo SIS11 |
|---|---|
| `nbofcert/nbcerti.ccerti` | `txtCertificado` |
| `nbofcert/nbcerti.xnprestamo` | `txtNoPrestamo` |
| `nbofcert/nbcerti.xnoperacion` | `tipoOperacion` |
| `nbofcert/nbcerti.xngarantia` | `txtNoGarantia` |
| `nbofcert/nbcerti.ctipo` | `cmbTipoObjeto` |
| `nbofcert/nbcerti.cactividad` | `cmbCategoriaActividad` |
| `nbofcert/nbcerti.mvalor` | `txtSA` |
| `nbofcert/nbcerti.criesgo` | `cmbUsoBien` |
| `nbofcert/nbcerti.finca` | `txtFinca` |
| `nbofcert/nbcerti.ctipofac` | `cmbTipoMaterial` |
| `nbofcert/nbcerti.rollo` | `txtRollo` |
| `nbofcert/nbcerti.xobsimp` | `txtArea` |
| `nbofcert/nbcerti.documento` | `txtDoc` |
| `nbofcert/nbcerti.xpisos` | `txtCantidadPisos` |
| `nbofcert/nbcerti.descripcion` | `Descripcion` |
| `nbofcert/nbcerti.cpais` | `cmbPais` |
| `nbofcert/nbcerti.cestado` | `cmbProvincia` |
| `nbofcert/nbcerti.cciudad` | `cmbMunicipio` |
| `nbofcert/nbcerti.ccorregi` | `cmbSector` |
| `nbofcert/nbcerti.cbarriada` | `cmbBarriadas` |
| `nbofcert/nbcerti.czoninun` | `manzana` |
| `nbofcert/nbcerti.cedificio` | `cmbEdificios` |
| `nbofcert/nbcerti.edificio_no` | `aptoocasa` |
| `nbofcert/nbcerti.calle_avenida` | `calleoavenida` |
| `nbofcert/nbcerti.czonsism` | `cmbZonaCresta` |
| `nbofcert/nbcerti.xdirecob` | `direccionexacta` |

`cmbBarriadas` y `cmbEdificios` son los campos de código. Sus textos visibles se manejan mediante `txtBarriadas` y `txtEdificios`, respectivamente.

### 5.3 Fianzas / Proyectos

- **WUC SIS9:** `wucDTproyectos`
- **ObjectDefinition SIS11:** `OBJFIANZA`

| Campo SIS9 | Campo SIS11 |
|---|---|
| `proyectos.cbeneficiario` | `cci_rif_afavor` |
| `maentes.xcliente` | `nombre` |
| `proyectos.xnprestamo` | `txtFiprestamo` |
| `proyectos.Vigencia_fianza` | `vigencia_fianza` |
| `proyectos.OProceder` | `ckOrdenProceder` |
| `proyectos.NContrato` | `txtNumeroContratoFianza` |
| `proyectos.num_actoPublico` | `txtActoPublico` |
| `proyectos.num_solprecio` | `txtSolicitudPrecio` |
| `proyectos.NLicitacion` | `txtNumeroLicitacion` |
| `proyectos.num_oc` | `txtOrdenCompra` |
| `proyectos.cclaries` | `clase_riesgo` |
| `proyectos.TLicitacion` | `tipo_licitacion` |
| `proyectos.num_compraMenor` | `txtCompraMenor` |
| `proyectos.num_referencia_ext` | `txtRefrendo` |
| `proyectos.NProyecto` | `txtNumeroProyecto` |
| `proyectos.f_actoPublico` | `f_acto_publico` |
| `proyectos.cactividad` | `actividad` |
| `proyectos.TVigencia` | `tipo_vigencia` |
| `proyectos.TCalendario` | `tipo_calendario` |
| `proyectos.NombProy` | `desc_objeto_afianzado` |
| `proyectos.Suma` | `suma_afianzada` |
| `proyectos.xobsimp` | `txtObservaciones` |
| `proyectos.xobserva` | `txtDescripcionEndoso` |
| `proyectos.valor_garantia` | `valor_garantia` |
| `proyectos.xgarantia` | `desc_garantia` |

Los nombres de campos de Fianzas que no se observan directamente en el formulario principal deben validarse contra la definición `OBJFIANZA` antes de ejecutar la migración.

### 5.4 Vida

- **WUC SIS9:** `wucDTvida`
- **ObjectDefinition SIS11:** `DT_ACCIDENTES_V1`

| Campo SIS9 | Campo SIS11 | Regla |
|---|---|---|
| `cvcerti.casegurado` | Relación con el contacto asegurado | No duplicar como texto si el asegurado ya está relacionado en la póliza. |
| `maentes.xcliente` | Contacto asegurado | Resolver mediante el contacto asociado a `casegurado`. |
| `cvcerti.altura` | `txtAltura` | Copiar el valor. |
| `cvcerti.peso` | `txtPeso` | Copiar el valor. |
| Edad calculada por `casegurado` | `txtEdadSuscripcion` | Calcular usando la fecha de nacimiento del contacto y la fecha de emisión. |
| `cvcerti.sumaasegurada` | `txtSumaAsegurada` | Copiar como suma asegurada. |
| `cvcerti.sumaexcedente` | `txtSumaExcedente` | Copiar el valor. |
| `cvcerti.cactividad` | `cmbOcupacion` | Homologar el código de actividad. |
| `adpoliza.xnprestamo` | `txtNoPrestamo` | Copiar el número de préstamo. |
| `cvcerti.tipoprestamo` | `cmbTipoPrestamo` | Homologar el código. |
| `cvcerti.NoCobis` | `txtNoCobis` | Copiar el número COBIS. |
| `cvcerti.cv_valorfinal` | `txtValorFinal` | Copiar el valor. |
| `cvcerti.cmonedaSalario` | `cmbMonedaSalario` | Homologar el código de moneda. |
| `cvcerti.cv_montomensual` | `txtMontoMensual` | Copiar el monto mensual. |
| `cvcerti.salario` | `txtSalario` | Copiar el salario. |
| `adpoliza.xcuentabanc` | `txtNoPoliza` | Validar el nombre exacto del campo en la definición vigente. |
| `cvcerti.cv_valoractual` | `txtValorActual` | Copiar el valor. |
| `adpoliza.cprog` | `cmbProducto` | Homologar el código de producto. |
| `cvcerti.cv_tasainteres` | `txtTasaInteres` | Copiar la tasa. |
| Fecha de nacimiento | Contacto asegurado | No se carga en el objeto; debe existir en el contacto. |
| `cvcerti.cv_valorfaltante` | `txtValorFaltante` | Copiar el valor. |
| `cvcerti.xobserva` | `txtObservaciones` | Copiar las observaciones. |

Las preguntas y respuestas de `ccerti_preguntas` y `ccerti_respuestas` requieren una revisión separada, porque no se identificó en el formulario estándar un campo único equivalente; deben conservarse como información adicional del objeto si el producto lo requiere.

### 5.5 Varios / Riesgos técnicos

- **WUC SIS9:** `wucDTmisc1`
- **ObjectDefinition SIS11:** `DT_RAMO_TECNICO`

| Campo SIS9 | Campo SIS11 |
|---|---|
| `rgofcert/rgcerti.ccerti` | `txtCertificado` |
| `rgofcert/rgcerti.cactividad` | `cmbActividadEconomica` |
| `ccategotr` | `CodigoCategoriaActividad` |
| `rgofcert/rgcerti.xproyecto` | `txtProyecto` |
| `rgofcert/rgcerti.mvalor` | `txtSA` |
| Estatus operativo fijo | Validar campo destino; no se identificó un control equivalente. |
| `rgofcert/rgcerti.xper_prue` | `txtPeriodoPrueba` |
| `rgofcert/rgcerti.xper_mant` | `txtPeriodoMantenimiento` |
| `rgofcert/rgcerti.xusobien` | `cmbUsoBien` |
| `rgofcert/rgcerti.cpais` | `cmbPais` |
| `rgofcert/rgcerti.cestado` | `cmbProvincia` |
| `rgofcert/rgcerti.OProceder` | `ckOrdenProceder` |
| `rgofcert/rgcerti.czonsism` | `cmbZonaCresta` |
| `rgofcert/rgcerti.xobserva` | `txtDescripcion` |
| `rgofcert/rgcerti.xdireccion` | `txtLocalizacion` |
| `rgofcert/rgcerti.xdescrip1` | `txtProyecto` |
| `ccategoria` | `cmbCategoria` |
| `ctipo` | `txtTipo` |
| `cmarca` | `cmbMarca` |
| `ccantidad` | `txtCantidad` |
| `cmodelo` | `cmbModelo` |
| `cpropiedad` | `txtPropietario` |
| `cano` | `txAnio` |
| `cserie` | `txtSerie` |

## 6. Validaciones antes de ejecutar la migración

1. Confirmar que cada nombre de campo indicado exista en la versión activa de la definición del objeto.
2. Validar los códigos de catálogos entre SIS9 y SIS11; no trasladar descripciones como códigos.
3. Para objetos de Vida, resolver primero el contacto asegurado y calcular la edad con la fecha correcta de emisión.
4. Para campos marcados como pendientes, consultar una póliza existente de SIS11 y revisar su `jValues` antes de definir la transformación final.
